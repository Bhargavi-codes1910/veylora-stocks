package com.applettek.veylora.billing;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

/** HMAC helpers for verifying Razorpay and Stripe signatures. Uses only the JDK. */
public final class SignatureUtil {

    private SignatureUtil() {
    }

    public static String hmacSha256Hex(String secret, byte[] data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] raw = mac.doFinal(data);
            StringBuilder sb = new StringBuilder(raw.length * 2);
            for (byte b : raw) {
                sb.append(String.format("%02x", b));
            }
            return sb.toString();
        } catch (Exception ex) {
            throw new IllegalStateException("HMAC computation failed", ex);
        }
    }

    public static boolean constantTimeEquals(String a, String b) {
        if (a == null || b == null) {
            return false;
        }
        return MessageDigest.isEqual(a.getBytes(StandardCharsets.UTF_8), b.getBytes(StandardCharsets.UTF_8));
    }

    /** Razorpay checkout signature: HMAC_SHA256(order_id + "|" + payment_id, key_secret). */
    public static boolean verifyRazorpayPayment(String keySecret, String orderId, String paymentId, String signature) {
        if (keySecret == null || keySecret.isEmpty() || orderId == null || paymentId == null || signature == null) {
            return false;
        }
        String expected = hmacSha256Hex(keySecret, (orderId + "|" + paymentId).getBytes(StandardCharsets.UTF_8));
        return constantTimeEquals(expected, signature.trim().toLowerCase());
    }

    /** Razorpay webhook signature: HMAC_SHA256(raw body, webhook_secret), hex. */
    public static boolean verifyRazorpayWebhook(String webhookSecret, byte[] rawBody, String signature) {
        if (webhookSecret == null || webhookSecret.isEmpty() || rawBody == null || signature == null) {
            return false;
        }
        return constantTimeEquals(hmacSha256Hex(webhookSecret, rawBody), signature.trim().toLowerCase());
    }

    /**
     * Stripe webhook signature. Header format: "t=timestamp,v1=signature[,v1=...]".
     * Signed payload is "timestamp.rawBody". Rejects timestamps outside the tolerance (replay protection).
     */
    public static boolean verifyStripeWebhook(String webhookSecret, byte[] rawBody, String header,
                                              long nowEpochSeconds, long toleranceSeconds) {
        if (webhookSecret == null || webhookSecret.isEmpty() || rawBody == null || header == null) {
            return false;
        }
        long timestamp = -1;
        java.util.List<String> signatures = new java.util.ArrayList<>();
        for (String part : header.split(",")) {
            String[] kv = part.trim().split("=", 2);
            if (kv.length != 2) {
                continue;
            }
            if (kv[0].equals("t")) {
                try {
                    timestamp = Long.parseLong(kv[1]);
                } catch (NumberFormatException ex) {
                    return false;
                }
            } else if (kv[0].equals("v1")) {
                signatures.add(kv[1]);
            }
        }
        if (timestamp < 0 || signatures.isEmpty()) {
            return false;
        }
        if (Math.abs(nowEpochSeconds - timestamp) > toleranceSeconds) {
            return false;
        }
        byte[] prefix = (timestamp + ".").getBytes(StandardCharsets.UTF_8);
        byte[] signed = new byte[prefix.length + rawBody.length];
        System.arraycopy(prefix, 0, signed, 0, prefix.length);
        System.arraycopy(rawBody, 0, signed, prefix.length, rawBody.length);
        String expected = hmacSha256Hex(webhookSecret, signed);
        for (String candidate : signatures) {
            if (constantTimeEquals(expected, candidate.toLowerCase())) {
                return true;
            }
        }
        return false;
    }
}
