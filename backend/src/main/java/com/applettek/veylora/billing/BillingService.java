package com.applettek.veylora.billing;

import com.applettek.veylora.billing.BillingDtos.*;
import com.applettek.veylora.domain.enums.AuditOutcome;
import com.applettek.veylora.domain.enums.CountryCode;
import com.applettek.veylora.exception.ApiException;
import com.applettek.veylora.security.VeyloraPrincipal;
import com.applettek.veylora.service.AuditLogService;
import com.fasterxml.jackson.databind.JsonNode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;

/**
 * Core subscription and payment logic. All amounts come from the database (never from the client).
 * Payment success is only ever recorded after a verified signature or a verified webhook.
 */
@Service
public class BillingService {

    private static final Logger log = LoggerFactory.getLogger(BillingService.class);
    private static final Duration RENEWAL_WINDOW = Duration.ofDays(7);
    private static final Duration STRIPE_GRACE = Duration.ofDays(3);
    private static final Duration REUSE_WINDOW = Duration.ofMinutes(30);

    record Plan(String code, String name, String description, List<String> features, int maxWatchlists,
                int maxAlerts, int maxSeats, long inrMinor, Long usdMinor, boolean active, int sortOrder) {
    }

    record SubRow(long id, long userId, String planCode, String pendingPlan, String country, String currency,
                  String provider, String providerSubId, String status, Instant start, Instant end,
                  boolean cancelAtEnd) {
    }

    record TxRow(long id, long userId, String planCode, String kind, String country, String currency,
                 long amountMinor, long refundedMinor, String provider, String orderId, String paymentId,
                 String providerSubId, String status, String failureReason, Instant createdAt) {
    }

    private final JdbcTemplate jdbc;
    private final BillingProperties props;
    private final ProviderClients providers;
    private final AuditLogService audit;

    public BillingService(JdbcTemplate jdbc, BillingProperties props, ProviderClients providers,
                          AuditLogService audit) {
        this.jdbc = jdbc;
        this.props = props;
        this.providers = providers;
        this.audit = audit;
    }

    // ------------------------------------------------------------------ mappers

    private static Instant inst(ResultSet rs, String col) throws SQLException {
        Timestamp t = rs.getTimestamp(col);
        return t == null ? null : t.toInstant();
    }

    private static Timestamp ts(Instant i) {
        return i == null ? null : Timestamp.from(i);
    }

    private static final RowMapper<Plan> PLAN_MAPPER = (rs, n) -> new Plan(
            rs.getString("code"), rs.getString("name"), rs.getString("description"),
            Arrays.stream(rs.getString("features").split("\n")).map(String::trim).filter(x -> !x.isEmpty()).toList(),
            rs.getInt("max_watchlists"), rs.getInt("max_alerts"), rs.getInt("max_seats"),
            rs.getLong("inr_amount_minor"),
            rs.getObject("usd_amount_minor") == null ? null : rs.getLong("usd_amount_minor"),
            rs.getBoolean("active"), rs.getInt("sort_order"));

    private static final RowMapper<SubRow> SUB_MAPPER = (rs, n) -> new SubRow(
            rs.getLong("id"), rs.getLong("user_id"), rs.getString("plan_code"), rs.getString("pending_plan_code"),
            rs.getString("country"), rs.getString("currency"), rs.getString("provider"),
            rs.getString("provider_subscription_id"), rs.getString("status"),
            inst(rs, "current_period_start"), inst(rs, "current_period_end"), rs.getBoolean("cancel_at_period_end"));

    private static final RowMapper<TxRow> TX_MAPPER = (rs, n) -> new TxRow(
            rs.getLong("id"), rs.getLong("user_id"), rs.getString("plan_code"), rs.getString("kind"),
            rs.getString("country"), rs.getString("currency"), rs.getLong("amount_minor"),
            rs.getLong("refunded_amount_minor"), rs.getString("provider"), rs.getString("provider_order_id"),
            rs.getString("provider_payment_id"), rs.getString("provider_subscription_id"), rs.getString("status"),
            rs.getString("failure_reason"), inst(rs, "created_at"));

    // ------------------------------------------------------------------ plans

    List<Plan> loadPlans() {
        return jdbc.query("SELECT * FROM subscription_plans WHERE active = TRUE ORDER BY sort_order", PLAN_MAPPER);
    }

    Plan plan(String code) {
        String normalized = code == null ? "" : code.trim().toUpperCase();
        List<Plan> found = jdbc.query("SELECT * FROM subscription_plans WHERE code = ? AND active = TRUE",
                PLAN_MAPPER, normalized);
        if (found.isEmpty()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "PLAN_NOT_FOUND", "That plan does not exist.");
        }
        return found.get(0);
    }

    private Plan paidPlan(String code) {
        Plan p = plan(code);
        if (p.sortOrder() == 0 || "FREE".equals(p.code())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "FREE_PLAN_NO_PAYMENT", "The Free plan does not need payment.");
        }
        return p;
    }

    private static PlanDto toDto(Plan p) {
        return new PlanDto(p.code(), p.name(), p.description(), p.features(), p.maxWatchlists(), p.maxAlerts(),
                p.maxSeats(), p.inrMinor(), p.usdMinor(), p.active());
    }

    @Transactional(readOnly = true)
    public PlansResponse listPlans() {
        return new PlansResponse(loadPlans().stream().map(BillingService::toDto).toList(),
                props.razorpayConfigured(), props.stripeConfigured(), props.razorpayUsdAvailable(),
                props.isLivePaymentsEnabled());
    }

    // ------------------------------------------------------------------ subscription state

    SubRow findSub(long userId) {
        List<SubRow> rows = jdbc.query("SELECT * FROM subscriptions WHERE user_id = ?", SUB_MAPPER, userId);
        return rows.isEmpty() ? null : rows.get(0);
    }

    private static Duration graceFor(SubRow s) {
        boolean stripeManaged = "STRIPE".equals(s.provider()) && !"CANCELLED".equals(s.status());
        return stripeManaged ? STRIPE_GRACE : Duration.ZERO;
    }

    static boolean isEntitled(SubRow s, Instant now) {
        if (s == null || s.end() == null) {
            return false;
        }
        boolean live = "ACTIVE".equals(s.status()) || "CANCELLED".equals(s.status()) || "PAST_DUE".equals(s.status());
        return live && now.isBefore(s.end().plus(graceFor(s)));
    }

    @Transactional(readOnly = true)
    public SubscriptionDto getMySubscription(VeyloraPrincipal principal) {
        SubRow s = findSub(principal.userId());
        Instant now = Instant.now();
        boolean entitled = isEntitled(s, now);
        Plan current = plan(entitled ? s.planCode() : "FREE");
        if (s == null) {
            return new SubscriptionDto("FREE", current.name(), "ACTIVE", true, null, null, null, null, null,
                    false, null, current.maxWatchlists(), current.maxAlerts(), current.maxSeats());
        }
        String status = entitled ? s.status()
                : (List.of("ACTIVE", "CANCELLED", "PAST_DUE").contains(s.status()) ? "EXPIRED" : s.status());
        return new SubscriptionDto(entitled ? s.planCode() : "FREE", current.name(), status, entitled,
                s.provider(), s.country(), s.currency(), s.start(), s.end(), s.cancelAtEnd(),
                entitled ? s.pendingPlan() : null, current.maxWatchlists(), current.maxAlerts(), current.maxSeats());
    }

    // ------------------------------------------------------------------ purchase classification

    private String classify(long userId, Plan target) {
        SubRow s = findSub(userId);
        Instant now = Instant.now();
        if (!isEntitled(s, now)) {
            return "NEW";
        }
        Plan current = plan(s.planCode());
        boolean nearEnd = now.isAfter(s.end().minus(RENEWAL_WINDOW));
        if (target.sortOrder() > current.sortOrder()) {
            return "UPGRADE";
        }
        if (target.sortOrder() == current.sortOrder()) {
            boolean autoRenewing = "STRIPE".equals(s.provider()) && "ACTIVE".equals(s.status());
            if (autoRenewing || !nearEnd) {
                throw new ApiException(HttpStatus.CONFLICT, "ALREADY_SUBSCRIBED",
                        "You already have an active subscription to this plan.");
            }
            return "RENEWAL";
        }
        if (target.code().equals(s.pendingPlan()) && nearEnd && !"STRIPE".equals(s.provider())) {
            return "RENEWAL";
        }
        throw new ApiException(HttpStatus.CONFLICT, "USE_DOWNGRADE",
                "To move to a lower plan, use the downgrade option.");
    }

    private static void requireCountry(String country, String expected) {
        if (country == null || !expected.equalsIgnoreCase(country.trim())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "COUNTRY_PROVIDER_MISMATCH",
                    "This payment method is not available for the selected country.");
        }
    }

    private long insertTx(long userId, Plan plan, String kind, String country, String currency, long amount,
                          String provider, String status) {
        String sql = "INSERT INTO payment_transactions (user_id, plan_code, kind, country, currency, amount_minor, "
                + "provider, status, idempotency_key, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)";
        KeyHolder kh = new GeneratedKeyHolder();
        Timestamp now = ts(Instant.now());
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            ps.setLong(1, userId);
            ps.setString(2, plan.code());
            ps.setString(3, kind);
            ps.setString(4, country);
            ps.setString(5, currency);
            ps.setLong(6, amount);
            ps.setString(7, provider);
            ps.setString(8, status);
            ps.setString(9, UUID.randomUUID().toString());
            ps.setTimestamp(10, now);
            ps.setTimestamp(11, now);
            return ps;
        }, kh);
        Number key = kh.getKey();
        if (key == null) {
            throw new IllegalStateException("No generated key for payment transaction");
        }
        return key.longValue();
    }

    private TxRow txById(long id) {
        List<TxRow> rows = jdbc.query("SELECT * FROM payment_transactions WHERE id = ?", TX_MAPPER, id);
        return rows.isEmpty() ? null : rows.get(0);
    }

    private String uidOf(long userId) {
        List<String> uid = jdbc.queryForList("SELECT firebase_uid FROM users WHERE id = ?", String.class, userId);
        return uid.isEmpty() ? "unknown" : uid.get(0);
    }

    private void auditEvent(long userId, String action, String resource, String country, AuditOutcome outcome) {
        try {
            CountryCode cc = "IN".equalsIgnoreCase(country) ? CountryCode.IN : CountryCode.US;
            audit.record(uidOf(userId), action, resource, cc, outcome);
        } catch (RuntimeException ex) {
            log.warn("Audit record failed for action {}", action);
        }
    }

    // ------------------------------------------------------------------ Razorpay (India, INR)

    @Transactional
    public CheckoutResult createRazorpayOrder(VeyloraPrincipal p, String planCode, String country) {
        props.requireRazorpay();
        String cc = country == null ? "" : country.trim().toUpperCase();
        boolean india = "IN".equals(cc);
        if (!india && !("US".equals(cc) && props.razorpayUsdAvailable())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "COUNTRY_PROVIDER_MISMATCH",
                    "This payment method is not available for the selected country.");
        }
        String currency = india ? "INR" : "USD";
        Plan plan = paidPlan(planCode);
        long amount = india ? plan.inrMinor() : (plan.usdMinor() == null ? 0 : plan.usdMinor());
        if (amount <= 0) {
            throw new ApiException(HttpStatus.CONFLICT, "PRICE_NOT_CONFIGURED",
                    "This plan has no " + currency + " price yet.");
        }
        String kind = classify(p.userId(), plan);

        List<TxRow> reusable = jdbc.query(
                "SELECT * FROM payment_transactions WHERE user_id = ? AND plan_code = ? AND provider = 'RAZORPAY' "
                        + "AND currency = ? AND status = 'CREATED' AND provider_order_id IS NOT NULL AND created_at > ? "
                        + "ORDER BY id DESC LIMIT 1",
                TX_MAPPER, p.userId(), plan.code(), currency, ts(Instant.now().minus(REUSE_WINDOW)));
        if (!reusable.isEmpty() && reusable.get(0).amountMinor() == amount) {
            TxRow t = reusable.get(0);
            return razorpayResult(t.id(), t.orderId(), amount, currency, plan, p.email());
        }

        long txId = insertTx(p.userId(), plan, kind, cc, currency, amount, "RAZORPAY", "CREATED");
        String orderId = providers.razorpayCreateOrder(amount, currency, "vey_" + txId,
                Map.of("tx_id", String.valueOf(txId), "user_id", String.valueOf(p.userId()), "plan", plan.code()));
        jdbc.update("UPDATE payment_transactions SET provider_order_id = ?, updated_at = ? WHERE id = ?",
                orderId, ts(Instant.now()), txId);
        auditEvent(p.userId(), "PAYMENT_ORDER_CREATED", "payment_transactions/" + txId, cc, AuditOutcome.PENDING);
        return razorpayResult(txId, orderId, amount, currency, plan, p.email());
    }

    private CheckoutResult razorpayResult(long txId, String orderId, long amount, String currency, Plan plan,
                                          String email) {
        return new CheckoutResult("RAZORPAY", txId, orderId, props.razorpayKeyId(), amount, currency, null,
                plan.code(), plan.name(), email);
    }

    @Transactional
    public TransactionDto verifyRazorpay(VeyloraPrincipal p, RazorpayVerifyRequest req) {
        props.requireRazorpay();
        List<TxRow> rows = jdbc.query(
                "SELECT * FROM payment_transactions WHERE provider = 'RAZORPAY' AND provider_order_id = ? AND user_id = ?",
                TX_MAPPER, req.razorpayOrderId(), p.userId());
        if (rows.isEmpty()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "PAYMENT_NOT_FOUND", "Payment record not found.");
        }
        TxRow tx = rows.get(0);
        if (!"SUCCEEDED".equals(tx.status())) {
            boolean valid = SignatureUtil.verifyRazorpayPayment(props.razorpayKeySecret(),
                    req.razorpayOrderId(), req.razorpayPaymentId(), req.razorpaySignature());
            if (!valid) {
                auditEvent(p.userId(), "PAYMENT_SIGNATURE_INVALID", "payment_transactions/" + tx.id(),
                        tx.country(), AuditOutcome.DENIED);
                throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_SIGNATURE",
                        "Payment verification failed. If money was deducted, it will be reconciled automatically.");
            }
            completeTransaction(tx.id(), req.razorpayPaymentId(), null, null);
        }
        return transactionDto(p.userId(), tx.id());
    }

    // ------------------------------------------------------------------ Stripe (USA, USD)

    @Transactional
    public CheckoutResult createStripeCheckout(VeyloraPrincipal p, String planCode, String country) {
        props.requireStripe();
        requireCountry(country, "US");
        Plan plan = paidPlan(planCode);
        Long usd = plan.usdMinor();
        if (usd == null || usd <= 0) {
            throw new ApiException(HttpStatus.CONFLICT, "PRICE_NOT_CONFIGURED",
                    "USD pricing for this plan has not been configured yet.");
        }
        String kind = classify(p.userId(), plan);

        List<TxRow> reusable = jdbc.query(
                "SELECT * FROM payment_transactions WHERE user_id = ? AND plan_code = ? AND provider = 'STRIPE' "
                        + "AND status = 'PENDING' AND provider_order_id IS NOT NULL AND created_at > ? "
                        + "ORDER BY id DESC LIMIT 1",
                TX_MAPPER, p.userId(), plan.code(), ts(Instant.now().minus(REUSE_WINDOW)));
        if (!reusable.isEmpty() && reusable.get(0).amountMinor() == usd) {
            String url = providers.stripeOpenSessionUrl(reusable.get(0).orderId());
            if (!url.isEmpty()) {
                return stripeResult(reusable.get(0).id(), url, plan, usd);
            }
        }

        long txId = insertTx(p.userId(), plan, kind, "US", "USD", usd, "STRIPE", "CREATED");
        String idemKey = jdbc.queryForObject("SELECT idempotency_key FROM payment_transactions WHERE id = ?",
                String.class, txId);
        JsonNode session = providers.stripeCreateCheckoutSession(usd, "USD", plan.name(), p.email(), txId,
                p.userId(), plan.code(),
                props.frontendBaseUrl() + "/payment-success?tx=" + txId,
                props.frontendBaseUrl() + "/payment-failure?tx=" + txId, idemKey);
        String sessionId = session.path("id").asText("");
        String url = session.path("url").asText("");
        if (sessionId.isEmpty() || url.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "PAYMENT_PROVIDER_ERROR",
                    "The payment provider could not complete the request. Please try again.");
        }
        jdbc.update("UPDATE payment_transactions SET provider_order_id = ?, status = 'PENDING', updated_at = ? WHERE id = ?",
                sessionId, ts(Instant.now()), txId);
        auditEvent(p.userId(), "PAYMENT_CHECKOUT_CREATED", "payment_transactions/" + txId, "US", AuditOutcome.PENDING);
        return stripeResult(txId, url, plan, usd);
    }

    private CheckoutResult stripeResult(long txId, String url, Plan plan, long amount) {
        return new CheckoutResult("STRIPE", txId, null, null, amount, "USD", url, plan.code(), plan.name(), null);
    }

    // ------------------------------------------------------------------ completion / failure / refund

    /**
     * Marks a transaction as paid exactly once and activates or extends the subscription.
     * Returns false if the transaction had already been processed (idempotent).
     */
    @Transactional
    public boolean completeTransaction(long txId, String providerPaymentId, String providerSubId, Instant periodEnd) {
        Instant now = Instant.now();
        int rows = jdbc.update(
                "UPDATE payment_transactions SET status = 'SUCCEEDED', failure_reason = NULL, "
                        + "provider_payment_id = COALESCE(provider_payment_id, ?), "
                        + "provider_subscription_id = COALESCE(?, provider_subscription_id), updated_at = ? "
                        + "WHERE id = ? AND status IN ('CREATED','PENDING','FAILED')",
                providerPaymentId, providerSubId, ts(now), txId);
        if (rows == 0) {
            return false;
        }
        TxRow tx = txById(txId);
        Plan plan = plan(tx.planCode());
        SubRow existing = findSub(tx.userId());

        Instant start = now;
        if ("RENEWAL".equals(tx.kind()) && existing != null && existing.end() != null && existing.end().isAfter(now)) {
            start = existing.end();
        }
        Instant end = periodEnd != null ? periodEnd : start.atZone(ZoneOffset.UTC).plusMonths(1).toInstant();
        String subId = providerSubId != null ? providerSubId : tx.providerSubId();

        if (existing == null) {
            jdbc.update("INSERT INTO subscriptions (user_id, plan_code, country, currency, provider, "
                            + "provider_subscription_id, status, current_period_start, current_period_end, "
                            + "cancel_at_period_end, created_at, updated_at) VALUES (?,?,?,?,?,?, 'ACTIVE', ?, ?, FALSE, ?, ?)",
                    tx.userId(), plan.code(), tx.country(), tx.currency(), tx.provider(), subId,
                    ts(start), ts(end), ts(now), ts(now));
        } else {
            jdbc.update("UPDATE subscriptions SET plan_code = ?, pending_plan_code = NULL, country = ?, currency = ?, "
                            + "provider = ?, provider_subscription_id = ?, status = 'ACTIVE', current_period_start = ?, "
                            + "current_period_end = ?, cancel_at_period_end = FALSE, cancelled_at = NULL, updated_at = ? "
                            + "WHERE user_id = ?",
                    plan.code(), tx.country(), tx.currency(), tx.provider(), subId, ts(start), ts(end), ts(now),
                    tx.userId());
            boolean replacedStripe = "STRIPE".equals(existing.provider()) && existing.providerSubId() != null
                    && !existing.providerSubId().equals(subId) && !"RENEWAL".equals(tx.kind());
            if (replacedStripe) {
                try {
                    providers.stripeCancelNow(existing.providerSubId());
                } catch (ApiException ex) {
                    log.warn("Could not cancel replaced Stripe subscription for user {}", tx.userId());
                }
            }
        }

        syncUserTier(tx.userId(), plan.code(), true);
        jdbc.update("INSERT INTO invoices (transaction_id, user_id, invoice_number, plan_code, amount_minor, currency, "
                        + "country, period_start, period_end, issued_at) VALUES (?,?,?,?,?,?,?,?,?,?)",
                txId, tx.userId(), invoiceNumber(txId, now), plan.code(), tx.amountMinor(), tx.currency(),
                tx.country(), ts(start), ts(end), ts(now));
        auditEvent(tx.userId(), "PAYMENT_SUCCEEDED", "payment_transactions/" + txId, tx.country(), AuditOutcome.SUCCESS);
        return true;
    }

    private static String invoiceNumber(long txId, Instant now) {
        var z = now.atZone(ZoneOffset.UTC);
        return String.format("VEY-%04d%02d-%06d", z.getYear(), z.getMonthValue(), txId);
    }

    private void syncUserTier(long userId, String planCode, boolean active) {
        String tier = !active || "FREE".equals(planCode) ? "FREE_PREVIEW"
                : ("PRO".equals(planCode) ? "PRO" : "INSTITUTIONAL");
        String status = active && !"FREE".equals(planCode) ? "ACTIVE" : "ACTIVE_PREVIEW";
        jdbc.update("UPDATE users SET subscription_tier = ?, subscription_status = ? WHERE id = ?", tier, status, userId);
    }

    @Transactional
    public void markFailed(String provider, String orderId, String reason) {
        String safe = reason == null ? "Payment failed" : reason.substring(0, Math.min(reason.length(), 190));
        jdbc.update("UPDATE payment_transactions SET status = 'FAILED', failure_reason = ?, updated_at = ? "
                        + "WHERE provider = ? AND provider_order_id = ? AND status IN ('CREATED','PENDING')",
                safe, ts(Instant.now()), provider, orderId);
    }

    /** Records a failed recurring charge and flags the subscription as past due. */
    @Transactional
    public void recordRenewalFailure(String providerSubId, String invoiceId) {
        List<SubRow> subs = jdbc.query("SELECT * FROM subscriptions WHERE provider_subscription_id = ?",
                SUB_MAPPER, providerSubId);
        if (subs.isEmpty()) {
            return;
        }
        SubRow s = subs.get(0);
        jdbc.update("UPDATE subscriptions SET status = 'PAST_DUE', updated_at = ? WHERE id = ? AND status = 'ACTIVE'",
                ts(Instant.now()), s.id());
        Plan plan = plan(s.planCode());
        long amount = plan.usdMinor() == null ? 0 : plan.usdMinor();
        long txId = insertTx(s.userId(), plan, "RENEWAL", s.country(), s.currency(), amount, "STRIPE", "FAILED");
        jdbc.update("UPDATE payment_transactions SET failure_reason = 'Renewal payment failed', "
                        + "provider_order_id = ?, provider_subscription_id = ? WHERE id = ?",
                "inv_fail_" + invoiceId, providerSubId, txId);
    }

    /** Creates and completes a renewal transaction for a Stripe recurring charge (idempotent per invoice). */
    @Transactional
    public void recordStripeRenewal(String providerSubId, String invoiceId, String paymentIntent,
                                    long amountPaid, Instant periodEnd) {
        List<SubRow> subs = jdbc.query("SELECT * FROM subscriptions WHERE provider_subscription_id = ?",
                SUB_MAPPER, providerSubId);
        if (subs.isEmpty()) {
            log.warn("Stripe renewal received for unknown subscription");
            return;
        }
        SubRow s = subs.get(0);
        Integer dup = jdbc.queryForObject(
                "SELECT COUNT(*) FROM payment_transactions WHERE provider = 'STRIPE' AND provider_order_id = ?",
                Integer.class, invoiceId);
        if (dup != null && dup > 0) {
            return;
        }
        Plan plan = plan(s.pendingPlan() != null ? s.pendingPlan() : s.planCode());
        long txId = insertTx(s.userId(), plan, "RENEWAL", s.country(), s.currency(), amountPaid, "STRIPE", "PENDING");
        jdbc.update("UPDATE payment_transactions SET provider_order_id = ? WHERE id = ?", invoiceId, txId);
        completeTransaction(txId, paymentIntent, providerSubId, periodEnd);
    }

    @Transactional
    public void expireStripeSubscription(String providerSubId) {
        List<SubRow> subs = jdbc.query("SELECT * FROM subscriptions WHERE provider_subscription_id = ?",
                SUB_MAPPER, providerSubId);
        if (subs.isEmpty()) {
            return;
        }
        SubRow s = subs.get(0);
        jdbc.update("UPDATE subscriptions SET status = 'EXPIRED', updated_at = ? WHERE id = ?", ts(Instant.now()), s.id());
        syncUserTier(s.userId(), "FREE", false);
    }

    /** Applies a refund total reported by the provider (absolute amount, so repeated events are harmless). */
    @Transactional
    public void markRefunded(String provider, String paymentId, long refundedTotalMinor) {
        List<TxRow> rows = jdbc.query("SELECT * FROM payment_transactions WHERE provider = ? AND provider_payment_id = ?",
                TX_MAPPER, provider, paymentId);
        if (rows.isEmpty()) {
            return;
        }
        TxRow tx = rows.get(0);
        long total = Math.max(tx.refundedMinor(), Math.min(refundedTotalMinor, tx.amountMinor()));
        boolean full = total >= tx.amountMinor();
        jdbc.update("UPDATE payment_transactions SET refunded_amount_minor = ?, status = ?, updated_at = ? WHERE id = ?",
                total, full ? "REFUNDED" : tx.status(), ts(Instant.now()), tx.id());
        if (full) {
            SubRow s = findSub(tx.userId());
            if (s != null && s.planCode().equals(tx.planCode())
                    && List.of("ACTIVE", "CANCELLED", "PAST_DUE").contains(s.status())) {
                jdbc.update("UPDATE subscriptions SET status = 'CANCELLED', cancel_at_period_end = TRUE, "
                                + "current_period_end = ?, cancelled_at = ?, updated_at = ? WHERE id = ?",
                        ts(Instant.now()), ts(Instant.now()), ts(Instant.now()), s.id());
                syncUserTier(tx.userId(), "FREE", false);
            }
        }
        auditEvent(tx.userId(), full ? "PAYMENT_REFUNDED" : "PAYMENT_PARTIALLY_REFUNDED",
                "payment_transactions/" + tx.id(), tx.country(), AuditOutcome.SUCCESS);
    }

    // ------------------------------------------------------------------ user actions

    @Transactional
    public SubscriptionDto cancel(VeyloraPrincipal p) {
        SubRow s = findSub(p.userId());
        if (!isEntitled(s, Instant.now()) || "CANCELLED".equals(s.status())) {
            throw new ApiException(HttpStatus.CONFLICT, "NO_ACTIVE_SUBSCRIPTION",
                    "There is no active subscription to cancel.");
        }
        if ("STRIPE".equals(s.provider()) && s.providerSubId() != null) {
            providers.stripeSetCancelAtPeriodEnd(s.providerSubId(), true);
        }
        Timestamp now = ts(Instant.now());
        jdbc.update("UPDATE subscriptions SET status = 'CANCELLED', cancel_at_period_end = TRUE, cancelled_at = ?, "
                + "pending_plan_code = NULL, updated_at = ? WHERE id = ?", now, now, s.id());
        auditEvent(p.userId(), "SUBSCRIPTION_CANCELLED", "subscriptions/" + s.id(), s.country(), AuditOutcome.SUCCESS);
        return getMySubscription(p);
    }

    @Transactional
    public SubscriptionDto downgrade(VeyloraPrincipal p, String planCode) {
        Plan target = plan(planCode);
        SubRow s = findSub(p.userId());
        if (!isEntitled(s, Instant.now())) {
            throw new ApiException(HttpStatus.CONFLICT, "NO_ACTIVE_SUBSCRIPTION", "There is no active subscription.");
        }
        if ("CANCELLED".equals(s.status())) {
            throw new ApiException(HttpStatus.CONFLICT, "ALREADY_CANCELLED",
                    "Your subscription is already set to end; you can subscribe again after it ends.");
        }
        Plan current = plan(s.planCode());
        if (target.sortOrder() >= current.sortOrder()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "NOT_A_DOWNGRADE", "Choose a lower plan to downgrade.");
        }
        if ("FREE".equals(target.code())) {
            return cancel(p);
        }
        if ("STRIPE".equals(s.provider()) && s.providerSubId() != null) {
            if (target.usdMinor() == null || target.usdMinor() <= 0) {
                throw new ApiException(HttpStatus.CONFLICT, "PRICE_NOT_CONFIGURED", "USD pricing is not configured for that plan.");
            }
            providers.stripeChangePrice(s.providerSubId(), target.name(), target.usdMinor(), "USD");
        }
        jdbc.update("UPDATE subscriptions SET pending_plan_code = ?, updated_at = ? WHERE id = ?",
                target.code(), ts(Instant.now()), s.id());
        auditEvent(p.userId(), "SUBSCRIPTION_DOWNGRADE_SCHEDULED", "subscriptions/" + s.id(), s.country(), AuditOutcome.SUCCESS);
        return getMySubscription(p);
    }

    @Transactional
    public CheckoutResult upgrade(VeyloraPrincipal p, String planCode, String country) {
        Plan target = paidPlan(planCode);
        SubRow s = findSub(p.userId());
        if (isEntitled(s, Instant.now()) && target.sortOrder() <= plan(s.planCode()).sortOrder()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "NOT_AN_UPGRADE", "Choose a higher plan to upgrade.");
        }
        boolean razorpay = "IN".equalsIgnoreCase(country) || !props.stripeConfigured();
        return razorpay
                ? createRazorpayOrder(p, planCode, country)
                : createStripeCheckout(p, planCode, country);
    }

    // ------------------------------------------------------------------ history, invoices

    private static final String TX_DTO_SQL = "SELECT t.id, t.plan_code, p.name AS plan_name, t.kind, t.provider, "
            + "t.country, t.currency, t.amount_minor, t.refunded_amount_minor, t.status, t.failure_reason, "
            + "t.created_at, i.id AS invoice_id FROM payment_transactions t "
            + "JOIN subscription_plans p ON p.code = t.plan_code "
            + "LEFT JOIN invoices i ON i.transaction_id = t.id ";

    private static final RowMapper<TransactionDto> TX_DTO_MAPPER = (rs, n) -> new TransactionDto(
            rs.getLong("id"), rs.getString("plan_code"), rs.getString("plan_name"), rs.getString("kind"),
            rs.getString("provider"), rs.getString("country"), rs.getString("currency"),
            rs.getLong("amount_minor"), rs.getLong("refunded_amount_minor"), rs.getString("status"),
            rs.getString("failure_reason"), inst(rs, "created_at"),
            rs.getObject("invoice_id") == null ? null : rs.getLong("invoice_id"));

    @Transactional(readOnly = true)
    public List<TransactionDto> history(VeyloraPrincipal p) {
        return jdbc.query(TX_DTO_SQL + "WHERE t.user_id = ? ORDER BY t.id DESC LIMIT 100", TX_DTO_MAPPER, p.userId());
    }

    @Transactional(readOnly = true)
    public TransactionDto transactionDto(long userId, long txId) {
        List<TransactionDto> rows = jdbc.query(TX_DTO_SQL + "WHERE t.id = ? AND t.user_id = ?",
                TX_DTO_MAPPER, txId, userId);
        if (rows.isEmpty()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "PAYMENT_NOT_FOUND", "Payment record not found.");
        }
        return rows.get(0);
    }

    @Transactional(readOnly = true)
    public InvoiceDto invoice(VeyloraPrincipal p, long invoiceId) {
        boolean staff = p.role() != null && !"USER".equals(p.role().name());
        List<InvoiceDto> rows = jdbc.query(
                "SELECT i.*, p.name AS plan_name, t.provider, u.email FROM invoices i "
                        + "JOIN subscription_plans p ON p.code = i.plan_code "
                        + "JOIN payment_transactions t ON t.id = i.transaction_id "
                        + "JOIN users u ON u.id = i.user_id WHERE i.id = ? AND (i.user_id = ? OR ?)",
                (rs, n) -> new InvoiceDto(rs.getLong("id"), rs.getString("invoice_number"), rs.getLong("transaction_id"),
                        rs.getString("plan_name"), rs.getLong("amount_minor"), rs.getString("currency"),
                        rs.getString("country"), rs.getString("provider"), rs.getString("email"),
                        inst(rs, "period_start"), inst(rs, "period_end"), inst(rs, "issued_at")),
                invoiceId, p.userId(), staff);
        if (rows.isEmpty()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "INVOICE_NOT_FOUND", "Invoice not found.");
        }
        return rows.get(0);
    }

    // ------------------------------------------------------------------ admin

    @Transactional(readOnly = true)
    public List<AdminTransactionDto> adminTransactions() {
        return jdbc.query("SELECT t.*, u.email FROM payment_transactions t JOIN users u ON u.id = t.user_id "
                        + "ORDER BY t.id DESC LIMIT 200",
                (rs, n) -> new AdminTransactionDto(rs.getLong("id"), rs.getLong("user_id"), rs.getString("email"),
                        rs.getString("plan_code"), rs.getString("kind"), rs.getString("provider"),
                        rs.getString("currency"), rs.getLong("amount_minor"), rs.getLong("refunded_amount_minor"),
                        rs.getString("status"), inst(rs, "created_at")));
    }

    @Transactional(readOnly = true)
    public List<AdminSubscriptionDto> adminSubscriptions() {
        return jdbc.query("SELECT s.*, u.email FROM subscriptions s JOIN users u ON u.id = s.user_id "
                        + "ORDER BY s.updated_at DESC LIMIT 200",
                (rs, n) -> new AdminSubscriptionDto(rs.getLong("id"), rs.getLong("user_id"), rs.getString("email"),
                        rs.getString("plan_code"), rs.getString("status"), rs.getString("provider"),
                        inst(rs, "current_period_end"), rs.getBoolean("cancel_at_period_end")));
    }

    @Transactional
    public void adminRefund(VeyloraPrincipal admin, long txId, Long amountMinor) {
        TxRow tx = txById(txId);
        if (tx == null) {
            throw new ApiException(HttpStatus.NOT_FOUND, "PAYMENT_NOT_FOUND", "Payment record not found.");
        }
        boolean refundable = "SUCCEEDED".equals(tx.status());
        if (!refundable || tx.paymentId() == null || tx.paymentId().isEmpty()) {
            throw new ApiException(HttpStatus.CONFLICT, "REFUND_UNAVAILABLE",
                    "This payment cannot be refunded from here. Use the payment provider dashboard.");
        }
        long remaining = tx.amountMinor() - tx.refundedMinor();
        long amount = amountMinor == null ? remaining : Math.min(amountMinor, remaining);
        if (amount <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_REFUND_AMOUNT", "Nothing left to refund.");
        }
        if ("RAZORPAY".equals(tx.provider())) {
            providers.razorpayRefund(tx.paymentId(), amount);
        } else {
            providers.stripeRefund(tx.paymentId(), amount);
        }
        markRefunded(tx.provider(), tx.paymentId(), tx.refundedMinor() + amount);
        if (tx.refundedMinor() + amount >= tx.amountMinor() && "STRIPE".equals(tx.provider())
                && tx.providerSubId() != null) {
            try {
                providers.stripeCancelNow(tx.providerSubId());
            } catch (ApiException ex) {
                log.warn("Could not cancel Stripe subscription after refund");
            }
        }
        audit.record(admin.firebaseUid(), "ADMIN_REFUND", "payment_transactions/" + txId, CountryCode.US, AuditOutcome.SUCCESS);
    }

    @Transactional
    public void adminSetPrices(VeyloraPrincipal admin, String code, Long inrMinor, Long usdMinor) {
        Plan plan = paidPlan(code);
        if ((inrMinor != null && inrMinor < 0) || (usdMinor != null && usdMinor < 0)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_PRICE", "Prices cannot be negative.");
        }
        if (inrMinor != null) {
            jdbc.update("UPDATE subscription_plans SET inr_amount_minor = ?, updated_at = ? WHERE code = ?",
                    inrMinor, ts(Instant.now()), plan.code());
        }
        if (usdMinor != null) {
            jdbc.update("UPDATE subscription_plans SET usd_amount_minor = ?, updated_at = ? WHERE code = ?",
                    usdMinor, ts(Instant.now()), plan.code());
        }
        audit.record(admin.firebaseUid(), "ADMIN_PLAN_PRICE_UPDATED", "subscription_plans/" + plan.code(),
                CountryCode.US, AuditOutcome.SUCCESS);
    }

    // ------------------------------------------------------------------ lookups used by webhooks and scheduler

    TxRow findTxByOrder(String provider, String orderId) {
        List<TxRow> rows = jdbc.query("SELECT * FROM payment_transactions WHERE provider = ? AND provider_order_id = ?",
                TX_MAPPER, provider, orderId);
        return rows.isEmpty() ? null : rows.get(0);
    }

    TxRow findTx(long id) {
        return txById(id);
    }

    @Transactional
    public int expireDueSubscriptions() {
        Instant now = Instant.now();
        int a = jdbc.update("UPDATE subscriptions SET status = 'EXPIRED', updated_at = ? WHERE "
                        + "((status = 'CANCELLED' OR provider = 'RAZORPAY') AND status IN ('ACTIVE','CANCELLED','PAST_DUE') AND current_period_end < ?)",
                ts(now), ts(now));
        int b = jdbc.update("UPDATE subscriptions SET status = 'EXPIRED', updated_at = ? WHERE provider = 'STRIPE' "
                        + "AND status IN ('ACTIVE','PAST_DUE') AND current_period_end < ?",
                ts(now), ts(now.minus(STRIPE_GRACE)));
        if (a + b > 0) {
            jdbc.update("UPDATE users SET subscription_tier = 'FREE_PREVIEW', subscription_status = 'ACTIVE_PREVIEW' "
                    + "WHERE id IN (SELECT user_id FROM subscriptions WHERE status = 'EXPIRED') "
                    + "AND subscription_status = 'ACTIVE'");
        }
        return a + b;
    }

    static boolean sameText(String a, String b) {
        return Objects.equals(a, b);
    }
}
