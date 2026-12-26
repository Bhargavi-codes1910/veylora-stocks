package com.applettek.veylora.billing;

import com.applettek.veylora.exception.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

/** Billing configuration read from environment variables. Secrets are never logged or returned to clients. */
@Component
public class BillingProperties {

    private final boolean livePaymentsEnabled;
    private final String razorpayKeyId;
    private final String razorpayKeySecret;
    private final String razorpayWebhookSecret;
    private final boolean razorpayInternational;
    private final String stripeSecretKey;
    private final String stripeWebhookSecret;
    private final String frontendBaseUrl;

    public BillingProperties(
            @Value("${veylora.billing.live-payments-enabled:false}") boolean livePaymentsEnabled,
            @Value("${veylora.billing.razorpay.key-id:}") String razorpayKeyId,
            @Value("${veylora.billing.razorpay.key-secret:}") String razorpayKeySecret,
            @Value("${veylora.billing.razorpay.webhook-secret:}") String razorpayWebhookSecret,
            @Value("${veylora.billing.razorpay.international-enabled:false}") boolean razorpayInternational,
            @Value("${veylora.billing.stripe.secret-key:}") String stripeSecretKey,
            @Value("${veylora.billing.stripe.webhook-secret:}") String stripeWebhookSecret,
            @Value("${veylora.billing.frontend-base-url:https://veylora-stocks.web.app}") String frontendBaseUrl
    ) {
        this.livePaymentsEnabled = livePaymentsEnabled;
        this.razorpayKeyId = razorpayKeyId.trim();
        this.razorpayKeySecret = razorpayKeySecret.trim();
        this.razorpayWebhookSecret = razorpayWebhookSecret.trim();
        this.razorpayInternational = razorpayInternational;
        this.stripeSecretKey = stripeSecretKey.trim();
        this.stripeWebhookSecret = stripeWebhookSecret.trim();
        this.frontendBaseUrl = frontendBaseUrl.trim().replaceAll("/+$", "");
    }

    public boolean razorpayConfigured() {
        return !razorpayKeyId.isEmpty() && !razorpayKeySecret.isEmpty() && keyModeAllowed(razorpayKeyId, "rzp_live_");
    }

    /** USD payments through Razorpay, only when the Razorpay account has international payments enabled. */
    public boolean razorpayUsdAvailable() {
        return razorpayInternational && razorpayConfigured();
    }

    public boolean stripeConfigured() {
        return !stripeSecretKey.isEmpty() && keyModeAllowed(stripeSecretKey, "sk_live_");
    }

    /** Live keys are refused unless live payments were explicitly enabled by the owner. */
    private boolean keyModeAllowed(String key, String livePrefix) {
        return livePaymentsEnabled || !key.startsWith(livePrefix);
    }

    public void requireRazorpay() {
        if (!razorpayConfigured()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "RAZORPAY_UNAVAILABLE",
                    "Razorpay payments are not available right now.");
        }
    }

    public void requireStripe() {
        if (!stripeConfigured()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "STRIPE_UNAVAILABLE",
                    "Stripe payments are not available right now.");
        }
    }

    public boolean isLivePaymentsEnabled() { return livePaymentsEnabled; }
    public String razorpayKeyId() { return razorpayKeyId; }
    public String razorpayKeySecret() { return razorpayKeySecret; }
    public String razorpayWebhookSecret() { return razorpayWebhookSecret; }
    public String stripeSecretKey() { return stripeSecretKey; }
    public String stripeWebhookSecret() { return stripeWebhookSecret; }
    public String frontendBaseUrl() { return frontendBaseUrl; }
}
