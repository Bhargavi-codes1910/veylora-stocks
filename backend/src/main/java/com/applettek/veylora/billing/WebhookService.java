package com.applettek.veylora.billing;

import com.applettek.veylora.exception.ApiException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.MessageDigest;
import java.time.Instant;

/**
 * Verifies and processes Razorpay and Stripe webhooks. Every event is recorded once
 * (provider + event id), so replays and duplicate deliveries are ignored.
 */
@Service
public class WebhookService {

    private static final Logger log = LoggerFactory.getLogger(WebhookService.class);
    private static final long STRIPE_TOLERANCE_SECONDS = 300;

    private final JdbcTemplate jdbc;
    private final BillingProperties props;
    private final BillingService billing;
    private final ObjectMapper mapper = new ObjectMapper();

    public WebhookService(JdbcTemplate jdbc, BillingProperties props, BillingService billing) {
        this.jdbc = jdbc;
        this.props = props;
        this.billing = billing;
    }

    /** Returns true if the event is new and was recorded; false if it was already processed. */
    private boolean recordEvent(String provider, String eventId, String type) {
        Integer existing = jdbc.queryForObject(
                "SELECT COUNT(*) FROM payment_webhook_events WHERE provider = ? AND event_id = ?",
                Integer.class, provider, eventId);
        if (existing != null && existing > 0) {
            return false;
        }
        try {
            jdbc.update("INSERT INTO payment_webhook_events (provider, event_id, event_type) VALUES (?,?,?)",
                    provider, eventId, type.substring(0, Math.min(type.length(), 80)));
            return true;
        } catch (DuplicateKeyException ex) {
            return false;
        }
    }

    private JsonNode parse(byte[] body) {
        try {
            return mapper.readTree(body);
        } catch (Exception ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "MALFORMED_WEBHOOK", "Malformed webhook body.");
        }
    }

    // ---------------------------------------------------------------- Razorpay

    @Transactional
    public void handleRazorpay(byte[] body, String signature, String eventIdHeader) {
        if (props.razorpayWebhookSecret().isEmpty()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "WEBHOOK_NOT_CONFIGURED", "Webhook not configured.");
        }
        if (!SignatureUtil.verifyRazorpayWebhook(props.razorpayWebhookSecret(), body, signature)) {
            log.warn("Rejected Razorpay webhook with invalid signature");
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_SIGNATURE", "Invalid webhook signature.");
        }
        JsonNode root = parse(body);
        String type = root.path("event").asText("");
        String eventId = (eventIdHeader != null && !eventIdHeader.isBlank()) ? eventIdHeader : sha256(body);
        if (!recordEvent("RAZORPAY", eventId, type)) {
            return;
        }
        log.info("Processing Razorpay webhook event type={}", type);
        JsonNode payload = root.path("payload");
        switch (type) {
            case "payment.captured", "order.paid" -> {
                JsonNode pay = payload.path("payment").path("entity");
                String orderId = pay.path("order_id").asText("");
                String paymentId = pay.path("id").asText("");
                BillingService.TxRow tx = billing.findTxByOrder("RAZORPAY", orderId);
                if (tx == null) {
                    log.warn("Razorpay webhook for unknown order");
                    return;
                }
                boolean amountOk = pay.path("amount").asLong(-1) == tx.amountMinor()
                        && tx.currency().equalsIgnoreCase(pay.path("currency").asText(""));
                if (!amountOk) {
                    log.warn("Razorpay webhook amount mismatch for transaction {}", tx.id());
                    billing.markFailed("RAZORPAY", orderId, "Amount mismatch");
                    return;
                }
                billing.completeTransaction(tx.id(), paymentId, null, null);
            }
            case "payment.failed" -> {
                JsonNode pay = payload.path("payment").path("entity");
                billing.markFailed("RAZORPAY", pay.path("order_id").asText(""),
                        pay.path("error_description").asText("Payment failed"));
            }
            case "refund.processed", "refund.created" -> {
                JsonNode refund = payload.path("refund").path("entity");
                String paymentId = refund.path("payment_id").asText("");
                long total = payload.path("payment").path("entity").path("amount_refunded").asLong(-1);
                if (!paymentId.isEmpty() && total >= 0) {
                    billing.markRefunded("RAZORPAY", paymentId, total);
                } else {
                    log.warn("Razorpay refund event without cumulative refund amount");
                }
            }
            default -> log.debug("Ignoring Razorpay event {}", type);
        }
    }

    // ---------------------------------------------------------------- Stripe

    @Transactional
    public void handleStripe(byte[] body, String signatureHeader) {
        if (props.stripeWebhookSecret().isEmpty()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "WEBHOOK_NOT_CONFIGURED", "Webhook not configured.");
        }
        if (!SignatureUtil.verifyStripeWebhook(props.stripeWebhookSecret(), body, signatureHeader,
                Instant.now().getEpochSecond(), STRIPE_TOLERANCE_SECONDS)) {
            log.warn("Rejected Stripe webhook with invalid signature");
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_SIGNATURE", "Invalid webhook signature.");
        }
        JsonNode event = parse(body);
        String type = event.path("type").asText("");
        String eventId = event.path("id").asText("");
        if (eventId.isEmpty() || !recordEvent("STRIPE", eventId, type)) {
            return;
        }
        log.info("Processing Stripe webhook event type={}", type);
        JsonNode obj = event.path("data").path("object");
        switch (type) {
            case "checkout.session.completed" -> {
                String sessionId = obj.path("id").asText("");
                BillingService.TxRow tx = billing.findTxByOrder("STRIPE", sessionId);
                if (tx == null) {
                    log.warn("Stripe checkout completed for unknown session");
                    return;
                }
                boolean paid = "paid".equals(obj.path("payment_status").asText(""));
                boolean amountOk = obj.path("amount_total").asLong(-1) == tx.amountMinor()
                        && tx.currency().equalsIgnoreCase(obj.path("currency").asText(""));
                if (!paid || !amountOk) {
                    log.warn("Stripe checkout not paid or amount mismatch for transaction {}", tx.id());
                    return;
                }
                billing.completeTransaction(tx.id(), null, obj.path("subscription").asText(null), null);
            }
            case "invoice.paid" -> {
                String reason = obj.path("billing_reason").asText("");
                String subId = obj.path("subscription").asText("");
                if ("subscription_cycle".equals(reason) && !subId.isEmpty()) {
                    long end = obj.path("lines").path("data").path(0).path("period").path("end").asLong(0);
                    billing.recordStripeRenewal(subId, obj.path("id").asText(""),
                            obj.path("payment_intent").asText(null), obj.path("amount_paid").asLong(0),
                            end > 0 ? Instant.ofEpochSecond(end) : null);
                }
            }
            case "invoice.payment_failed" -> {
                String subId = obj.path("subscription").asText("");
                if (!subId.isEmpty()) {
                    billing.recordRenewalFailure(subId, obj.path("id").asText(""));
                }
            }
            case "customer.subscription.deleted" -> billing.expireStripeSubscription(obj.path("id").asText(""));
            case "checkout.session.expired" -> billing.markFailed("STRIPE", obj.path("id").asText(""), "Checkout expired");
            case "charge.refunded" -> {
                String pi = obj.path("payment_intent").asText("");
                if (!pi.isEmpty()) {
                    billing.markRefunded("STRIPE", pi, obj.path("amount_refunded").asLong(0));
                }
            }
            default -> log.debug("Ignoring Stripe event {}", type);
        }
    }

    private static String sha256(byte[] data) {
        try {
            byte[] d = MessageDigest.getInstance("SHA-256").digest(data);
            StringBuilder sb = new StringBuilder();
            for (byte b : d) {
                sb.append(String.format("%02x", b));
            }
            return sb.toString();
        } catch (Exception ex) {
            throw new IllegalStateException(ex);
        }
    }
}
