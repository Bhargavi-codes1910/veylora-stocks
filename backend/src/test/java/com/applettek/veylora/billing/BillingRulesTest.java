package com.applettek.veylora.billing;

import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class BillingRulesTest {

    private static BillingService.SubRow sub(String provider, String status, Instant end) {
        return new BillingService.SubRow(1, 1, "PRO", null, "IN", "INR", provider, null, status,
                end.minus(Duration.ofDays(30)), end, false);
    }

    @Test
    void liveKeysAreRefusedUnlessLivePaymentsEnabled() {
        BillingProperties testMode = new BillingProperties(false, "rzp_live_abc", "secret", "wh", false,
                "sk_live_abc", "whsec", "https://example.test");
        assertFalse(testMode.razorpayConfigured());
        assertFalse(testMode.stripeConfigured());

        BillingProperties sandbox = new BillingProperties(false, "rzp_test_abc", "secret", "wh", false,
                "sk_test_abc", "whsec", "https://example.test");
        assertTrue(sandbox.razorpayConfigured());
        assertTrue(sandbox.stripeConfigured());

        BillingProperties unconfigured = new BillingProperties(false, "", "", "", false, "", "", "https://example.test");
        assertFalse(unconfigured.razorpayConfigured());
        assertFalse(unconfigured.stripeConfigured());

        BillingProperties intl = new BillingProperties(false, "rzp_test_abc", "secret", "wh", true,
                "", "", "https://example.test");
        assertTrue(intl.razorpayUsdAvailable());
        assertFalse(sandbox.razorpayUsdAvailable());
    }

    @Test
    void entitlementFollowsPaidPeriod() {
        Instant now = Instant.now();
        assertTrue(BillingService.isEntitled(sub("RAZORPAY", "ACTIVE", now.plus(Duration.ofDays(5))), now));
        assertFalse(BillingService.isEntitled(sub("RAZORPAY", "ACTIVE", now.minus(Duration.ofHours(1))), now));
        assertTrue(BillingService.isEntitled(sub("RAZORPAY", "CANCELLED", now.plus(Duration.ofDays(2))), now));
        assertFalse(BillingService.isEntitled(sub("RAZORPAY", "EXPIRED", now.plus(Duration.ofDays(2))), now));
        // Stripe renewals get a short grace period for webhook delays
        assertTrue(BillingService.isEntitled(sub("STRIPE", "ACTIVE", now.minus(Duration.ofDays(1))), now));
        assertFalse(BillingService.isEntitled(sub("STRIPE", "ACTIVE", now.minus(Duration.ofDays(4))), now));
        assertFalse(BillingService.isEntitled(null, now));
    }
}
