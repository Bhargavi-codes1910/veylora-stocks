package com.applettek.veylora.billing;

import com.applettek.veylora.domain.enums.AuditOutcome;
import com.applettek.veylora.domain.enums.CountryCode;
import com.applettek.veylora.exception.ApiException;
import com.applettek.veylora.security.VeyloraPrincipal;
import com.applettek.veylora.service.AuditLogService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.time.Instant;

/**
 * Self-service account deletion. The user row is anonymized rather than removed, because payment
 * transactions and invoices may have to be kept for tax and legal reasons. Personal data is removed.
 */
@Service
public class AccountService {

    private static final Logger log = LoggerFactory.getLogger(AccountService.class);

    private final JdbcTemplate jdbc;
    private final BillingService billing;
    private final ProviderClients providers;
    private final AuditLogService audit;

    public AccountService(JdbcTemplate jdbc, BillingService billing, ProviderClients providers,
                          AuditLogService audit) {
        this.jdbc = jdbc;
        this.billing = billing;
        this.providers = providers;
        this.audit = audit;
    }

    @Transactional
    public void deleteAccount(VeyloraPrincipal principal) {
        if (principal.role() != null && !"USER".equals(principal.role().name())) {
            throw new ApiException(HttpStatus.CONFLICT, "ADMIN_ACCOUNT_PROTECTED",
                    "Staff accounts must be removed by another administrator.");
        }
        long userId = principal.userId();
        Timestamp now = Timestamp.from(Instant.now());

        BillingService.SubRow sub = billing.findSub(userId);
        if (sub != null) {
            if ("STRIPE".equals(sub.provider()) && sub.providerSubId() != null) {
                try {
                    providers.stripeCancelNow(sub.providerSubId());
                } catch (ApiException ex) {
                    log.warn("Could not cancel Stripe subscription during account deletion");
                }
            }
            jdbc.update("UPDATE subscriptions SET status = 'EXPIRED', cancel_at_period_end = TRUE, "
                    + "pending_plan_code = NULL, current_period_end = ?, updated_at = ? WHERE user_id = ?",
                    now, now, userId);
        }

        jdbc.update("DELETE FROM watchlists WHERE user_id = ?", userId);
        jdbc.update("DELETE FROM price_alerts WHERE user_id = ?", userId);

        audit.record(principal.firebaseUid(), "ACCOUNT_DELETED", "users/" + userId, CountryCode.US,
                AuditOutcome.SUCCESS);

        jdbc.update("UPDATE users SET firebase_uid = CONCAT('deleted-', id), "
                + "email = CONCAT('deleted-', id, '@deleted.invalid'), email_verified = FALSE, "
                + "display_name = 'Deleted user', role = 'USER', subscription_tier = 'FREE_PREVIEW', "
                + "subscription_status = 'ACTIVE_PREVIEW' WHERE id = ?", userId);
    }
}
