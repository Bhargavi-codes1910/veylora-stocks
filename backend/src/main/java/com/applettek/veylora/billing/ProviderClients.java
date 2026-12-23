package com.applettek.veylora.billing;

import com.applettek.veylora.exception.ApiException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Thin REST clients for Razorpay and Stripe using only the JDK HTTP client.
 * No payment SDK is added. Secrets are only used in Authorization headers and never logged.
 */
@Component
public class ProviderClients {

    private static final Logger log = LoggerFactory.getLogger(ProviderClients.class);

    private final BillingProperties props;
    private final ObjectMapper mapper = new ObjectMapper();
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();

    public ProviderClients(BillingProperties props) {
        this.props = props;
    }

    // ---------------- Razorpay ----------------

    public String razorpayCreateOrder(long amountMinor, String currency, String receipt, Map<String, String> notes) {
        props.requireRazorpay();
        try {
            Map<String, Object> body = new LinkedHashMap<>();
            body.put("amount", amountMinor);
            body.put("currency", currency);
            body.put("receipt", receipt);
            body.put("notes", notes);
            JsonNode res = razorpayCall("POST", "/v1/orders", mapper.writeValueAsString(body));
            String id = res.path("id").asText("");
            if (id.isEmpty()) {
                throw providerError("RAZORPAY", "missing order id");
            }
            return id;
        } catch (ApiException ex) {
            throw ex;
        } catch (Exception ex) {
            throw providerError("RAZORPAY", ex.getClass().getSimpleName());
        }
    }

    public String razorpayRefund(String paymentId, long amountMinor) {
        props.requireRazorpay();
        try {
            Map<String, Object> body = Map.of("amount", amountMinor);
            JsonNode res = razorpayCall("POST", "/v1/payments/" + paymentId + "/refund", mapper.writeValueAsString(body));
            return res.path("id").asText("");
        } catch (ApiException ex) {
            throw ex;
        } catch (Exception ex) {
            throw providerError("RAZORPAY", ex.getClass().getSimpleName());
        }
    }

    private JsonNode razorpayCall(String method, String path, String json) throws Exception {
        String basic = Base64.getEncoder().encodeToString(
                (props.razorpayKeyId() + ":" + props.razorpayKeySecret()).getBytes(StandardCharsets.UTF_8));
        HttpRequest request = HttpRequest.newBuilder(URI.create("https://api.razorpay.com" + path))
                .timeout(Duration.ofSeconds(20))
                .header("Authorization", "Basic " + basic)
                .header("Content-Type", "application/json")
                .method(method, HttpRequest.BodyPublishers.ofString(json))
                .build();
        HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() / 100 != 2) {
            throw providerError("RAZORPAY", "HTTP " + response.statusCode());
        }
        return mapper.readTree(response.body());
    }

    // ---------------- Stripe ----------------

    /** Creates a hosted Checkout Session in subscription mode with an inline monthly price. */
    public JsonNode stripeCreateCheckoutSession(long amountMinor, String currency, String planName, String email,
                                                long transactionId, long userId, String planCode,
                                                String successUrl, String cancelUrl, String idempotencyKey) {
        props.requireStripe();
        Map<String, String> f = new LinkedHashMap<>();
        f.put("mode", "subscription");
        f.put("success_url", successUrl);
        f.put("cancel_url", cancelUrl);
        f.put("client_reference_id", String.valueOf(transactionId));
        f.put("customer_email", email);
        f.put("line_items[0][quantity]", "1");
        f.put("line_items[0][price_data][currency]", currency.toLowerCase());
        f.put("line_items[0][price_data][unit_amount]", String.valueOf(amountMinor));
        f.put("line_items[0][price_data][recurring][interval]", "month");
        f.put("line_items[0][price_data][product_data][name]", "Veylora " + planName);
        f.put("metadata[tx_id]", String.valueOf(transactionId));
        f.put("metadata[user_id]", String.valueOf(userId));
        f.put("metadata[plan]", planCode);
        f.put("subscription_data[metadata][tx_id]", String.valueOf(transactionId));
        return stripeCall("POST", "/v1/checkout/sessions", f, idempotencyKey);
    }

    /** Returns the hosted checkout URL of a still-open session, or an empty string. */
    public String stripeOpenSessionUrl(String sessionId) {
        props.requireStripe();
        JsonNode s = stripeCall("GET", "/v1/checkout/sessions/" + sessionId, null, null);
        if (!"open".equals(s.path("status").asText(""))) {
            return "";
        }
        return s.path("url").asText("");
    }

    public void stripeSetCancelAtPeriodEnd(String subscriptionId, boolean cancel) {
        props.requireStripe();
        stripeCall("POST", "/v1/subscriptions/" + subscriptionId,
                Map.of("cancel_at_period_end", String.valueOf(cancel)), null);
    }

    public void stripeCancelNow(String subscriptionId) {
        props.requireStripe();
        stripeCall("DELETE", "/v1/subscriptions/" + subscriptionId, Map.of(), null);
    }

    /** Switches the recurring price from the next billing cycle, without proration. */
    public void stripeChangePrice(String subscriptionId, String planName, long amountMinor, String currency) {
        props.requireStripe();
        JsonNode sub = stripeCall("GET", "/v1/subscriptions/" + subscriptionId, null, null);
        String itemId = sub.path("items").path("data").path(0).path("id").asText("");
        if (itemId.isEmpty()) {
            throw providerError("STRIPE", "missing subscription item");
        }
        Map<String, String> f = new LinkedHashMap<>();
        f.put("items[0][id]", itemId);
        f.put("items[0][price_data][currency]", currency.toLowerCase());
        f.put("items[0][price_data][unit_amount]", String.valueOf(amountMinor));
        f.put("items[0][price_data][recurring][interval]", "month");
        String productId = stripeCall("POST", "/v1/products", Map.of("name", "Veylora " + planName), null)
                .path("id").asText("");
        if (productId.isEmpty()) {
            throw providerError("STRIPE", "missing product id");
        }
        f.put("items[0][price_data][product]", productId);
        f.put("proration_behavior", "none");
        stripeCall("POST", "/v1/subscriptions/" + subscriptionId, f, null);
    }

    public String stripeRefund(String paymentIntentId, long amountMinor) {
        props.requireStripe();
        Map<String, String> f = new LinkedHashMap<>();
        f.put("payment_intent", paymentIntentId);
        f.put("amount", String.valueOf(amountMinor));
        return stripeCall("POST", "/v1/refunds", f, null).path("id").asText("");
    }

    private JsonNode stripeCall(String method, String path, Map<String, String> form, String idempotencyKey) {
        try {
            HttpRequest.Builder b = HttpRequest.newBuilder(URI.create("https://api.stripe.com" + path))
                    .timeout(Duration.ofSeconds(20))
                    .header("Authorization", "Bearer " + props.stripeSecretKey());
            if (idempotencyKey != null) {
                b.header("Idempotency-Key", idempotencyKey);
            }
            if (form != null && !form.isEmpty() && !"GET".equals(method)) {
                StringBuilder sb = new StringBuilder();
                for (Map.Entry<String, String> e : form.entrySet()) {
                    if (sb.length() > 0) {
                        sb.append('&');
                    }
                    sb.append(URLEncoder.encode(e.getKey(), StandardCharsets.UTF_8))
                            .append('=')
                            .append(URLEncoder.encode(e.getValue(), StandardCharsets.UTF_8));
                }
                b.header("Content-Type", "application/x-www-form-urlencoded");
                b.method(method, HttpRequest.BodyPublishers.ofString(sb.toString()));
            } else {
                b.method(method, HttpRequest.BodyPublishers.noBody());
            }
            HttpResponse<String> response = http.send(b.build(), HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() / 100 != 2) {
                throw providerError("STRIPE", "HTTP " + response.statusCode());
            }
            return mapper.readTree(response.body());
        } catch (ApiException ex) {
            throw ex;
        } catch (Exception ex) {
            throw providerError("STRIPE", ex.getClass().getSimpleName());
        }
    }

    private ApiException providerError(String provider, String detail) {
        log.warn("Payment provider call failed: provider={} detail={}", provider, detail);
        return new ApiException(HttpStatus.BAD_GATEWAY, "PAYMENT_PROVIDER_ERROR",
                "The payment provider could not complete the request. Please try again.");
    }
}
