package com.applettek.veylora.billing;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;

public final class BillingDtos {

    private BillingDtos() {
    }

    public record PlanDto(
            String code, String name, String description, List<String> features,
            int maxWatchlists, int maxAlerts, int maxSeats,
            long inrAmountMinor, Long usdAmountMinor, boolean active
    ) {
    }

    public record PlansResponse(List<PlanDto> plans, boolean razorpayAvailable, boolean stripeAvailable,
                                boolean razorpayUsdAvailable, boolean livePaymentsEnabled) {
    }

    public record SubscriptionDto(
            String planCode, String planName, String status, boolean entitled, String provider,
            String country, String currency, Instant currentPeriodStart, Instant currentPeriodEnd,
            boolean cancelAtPeriodEnd, String pendingPlanCode, int maxWatchlists, int maxAlerts, int maxSeats
    ) {
    }

    public record CheckoutRequest(
            @NotBlank @Size(max = 24) String planCode,
            @NotBlank @Size(min = 2, max = 2) String country
    ) {
    }

    public record PlanChangeRequest(@NotBlank @Size(max = 24) String planCode) {
    }

    public record CheckoutResult(
            String provider, Long transactionId, String orderId, String keyId, Long amountMinor,
            String currency, String checkoutUrl, String planCode, String planName, String email
    ) {
    }

    public record RazorpayVerifyRequest(
            @NotBlank @Size(max = 100) String razorpayOrderId,
            @NotBlank @Size(max = 100) String razorpayPaymentId,
            @NotBlank @Size(max = 200) String razorpaySignature
    ) {
    }

    public record TransactionDto(
            Long id, String planCode, String planName, String kind, String provider, String country,
            String currency, long amountMinor, long refundedAmountMinor, String status, String failureReason,
            Instant createdAt, Long invoiceId
    ) {
    }

    public record InvoiceDto(
            Long id, String invoiceNumber, Long transactionId, String planName, long amountMinor,
            String currency, String country, String provider, String customerEmail,
            Instant periodStart, Instant periodEnd, Instant issuedAt
    ) {
    }

    public record AdminTransactionDto(
            Long id, Long userId, String userEmail, String planCode, String kind, String provider,
            String currency, long amountMinor, long refundedAmountMinor, String status, Instant createdAt
    ) {
    }

    public record AdminSubscriptionDto(
            Long id, Long userId, String userEmail, String planCode, String status, String provider,
            Instant currentPeriodEnd, boolean cancelAtPeriodEnd
    ) {
    }

    public record RefundRequest(Long amountMinor) {
    }

    public record PriceUpdateRequest(Long inrAmountMinor, Long usdAmountMinor) {
    }
}
