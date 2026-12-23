package com.applettek.veylora.billing;

import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Reference signatures were computed independently with Python's hmac module. */
class SignatureUtilTest {

    private static final String RZP_PAYMENT_SIG = "bb3ffcace981db76680e64d8c005845b9e2632673b061fa4d06765d5a3a7c469";
    private static final String RZP_WEBHOOK_SIG = "4456528c55a407f39fc9555e3f02b9b9e354a316fc5e831dd9bb778ce8b85a13";
    private static final String STRIPE_SIG = "2ed18f0eef8e3c4311a063b02a69bb6cae5a38e34669305474d190d5762f95df";
    private static final byte[] BODY = "{\"event\":\"payment.captured\"}".getBytes(StandardCharsets.UTF_8);

    @Test
    void razorpayPaymentSignatureValidAndInvalid() {
        assertTrue(SignatureUtil.verifyRazorpayPayment("rzp_secret", "order_ABC", "pay_XYZ", RZP_PAYMENT_SIG));
        assertFalse(SignatureUtil.verifyRazorpayPayment("rzp_secret", "order_ABC", "pay_OTHER", RZP_PAYMENT_SIG));
        assertFalse(SignatureUtil.verifyRazorpayPayment("wrong", "order_ABC", "pay_XYZ", RZP_PAYMENT_SIG));
        assertFalse(SignatureUtil.verifyRazorpayPayment("rzp_secret", "order_ABC", "pay_XYZ", ""));
    }

    @Test
    void razorpayWebhookSignature() {
        assertTrue(SignatureUtil.verifyRazorpayWebhook("whsec_rz", BODY, RZP_WEBHOOK_SIG));
        assertFalse(SignatureUtil.verifyRazorpayWebhook("whsec_rz", "{}".getBytes(StandardCharsets.UTF_8), RZP_WEBHOOK_SIG));
        assertFalse(SignatureUtil.verifyRazorpayWebhook("", BODY, RZP_WEBHOOK_SIG));
    }

    @Test
    void stripeWebhookSignatureAndReplayWindow() {
        String header = "t=1700000000,v1=" + STRIPE_SIG;
        assertTrue(SignatureUtil.verifyStripeWebhook("whsec_st", BODY, header, 1700000100L, 300));
        assertFalse(SignatureUtil.verifyStripeWebhook("whsec_st", BODY, header, 1700001000L, 300));
        assertFalse(SignatureUtil.verifyStripeWebhook("whsec_st", "{}".getBytes(StandardCharsets.UTF_8), header, 1700000100L, 300));
        assertFalse(SignatureUtil.verifyStripeWebhook("whsec_st", BODY, null, 1700000100L, 300));
        assertFalse(SignatureUtil.verifyStripeWebhook("whsec_st", BODY, "garbage", 1700000100L, 300));
    }
}
