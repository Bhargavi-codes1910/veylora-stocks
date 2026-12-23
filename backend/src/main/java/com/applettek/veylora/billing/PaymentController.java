package com.applettek.veylora.billing;

import com.applettek.veylora.billing.BillingDtos.*;
import com.applettek.veylora.security.VeyloraPrincipal;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/payments")
@Tag(name = "Payments")
public class PaymentController {
    private final BillingService billing;
    private final WebhookService webhooks;

    public PaymentController(BillingService billing, WebhookService webhooks) {
        this.billing = billing;
        this.webhooks = webhooks;
    }

    @PostMapping("/razorpay/order")
    @ResponseStatus(HttpStatus.CREATED)
    public CheckoutResult razorpayOrder(@AuthenticationPrincipal VeyloraPrincipal principal,
                                        @Valid @RequestBody CheckoutRequest req) {
        return billing.createRazorpayOrder(principal, req.planCode(), req.country());
    }

    @PostMapping("/razorpay/verify")
    public TransactionDto razorpayVerify(@AuthenticationPrincipal VeyloraPrincipal principal,
                                         @Valid @RequestBody RazorpayVerifyRequest req) {
        return billing.verifyRazorpay(principal, req);
    }

    @PostMapping("/stripe/checkout")
    @ResponseStatus(HttpStatus.CREATED)
    public CheckoutResult stripeCheckout(@AuthenticationPrincipal VeyloraPrincipal principal,
                                         @Valid @RequestBody CheckoutRequest req) {
        return billing.createStripeCheckout(principal, req.planCode(), req.country());
    }

    @PostMapping("/razorpay/webhook")
    public Map<String, Boolean> razorpayWebhook(
            @RequestBody byte[] body,
            @RequestHeader(value = "X-Razorpay-Signature", required = false) String signature,
            @RequestHeader(value = "X-Razorpay-Event-Id", required = false) String eventId) {
        webhooks.handleRazorpay(body, signature, eventId);
        return Map.of("received", true);
    }

    @PostMapping("/stripe/webhook")
    public Map<String, Boolean> stripeWebhook(
            @RequestBody byte[] body,
            @RequestHeader(value = "Stripe-Signature", required = false) String signature) {
        webhooks.handleStripe(body, signature);
        return Map.of("received", true);
    }

    @GetMapping("/history")
    public List<TransactionDto> history(@AuthenticationPrincipal VeyloraPrincipal principal) {
        return billing.history(principal);
    }

    @GetMapping("/transactions/{id}")
    public TransactionDto transaction(@AuthenticationPrincipal VeyloraPrincipal principal, @PathVariable long id) {
        return billing.transactionDto(principal.userId(), id);
    }

    @GetMapping("/invoices/{id}")
    public InvoiceDto invoice(@AuthenticationPrincipal VeyloraPrincipal principal, @PathVariable long id) {
        return billing.invoice(principal, id);
    }
}
