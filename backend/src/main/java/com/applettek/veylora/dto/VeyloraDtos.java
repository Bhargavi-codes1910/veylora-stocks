package com.applettek.veylora.dto;

import com.applettek.veylora.domain.enums.*;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;

public final class VeyloraDtos {

    private VeyloraDtos() {
    }

    public record StockQuoteDto(
            String symbol,
            String companyName,
            CountryCode market,
            ExchangeCode exchange,
            ExchangeCode secondaryExchange,
            CurrencyCode currency,
            BigDecimal price,
            BigDecimal dailyChangePct,
            MarketDataSource dataSource,
            boolean isDemo,
            Instant quotedAt,
            String sector,
            String headquarters,
            String marketCapLabel,
            String summary
    ) {
    }

    public record UserProfileDto(
            Long id,
            String firebaseUid,
            String email,
            boolean emailVerified,
            String displayName,
            CountryCode country,
            CurrencyCode currency,
            String timezone,
            UserRole role,
            SubscriptionTier subscriptionTier,
            SubscriptionStatus subscriptionStatus,
            String mfaStatus
    ) {
    }

    public record UpdateUserPreferencesRequest(
            @NotBlank @Size(min = 2, max = 100) String displayName,
            @NotNull CountryCode country,
            @NotBlank @Size(min = 3, max = 64) @Pattern(regexp = "^[a-zA-Z0-9_\\-/]+$") String timezone,
            @NotBlank @Pattern(regexp = "^(RECOMMENDED|TOTP_PLANNED|ENROLLED)$") String mfaStatus
    ) {
    }

    public record UpdateUserRoleRequest(
            @NotNull UserRole role
    ) {
    }

    public record WatchlistItemDto(
            String symbol,
            String companyName,
            CountryCode market,
            ExchangeCode exchange,
            CurrencyCode currency,
            BigDecimal price,
            BigDecimal dailyChangePct,
            boolean isDemo,
            Instant addedAt
    ) {
    }

    public record CreateAlertRequest(
            @NotBlank @Size(min = 1, max = 20) @Pattern(regexp = "^[A-Z0-9._\\-]+$") String symbol,
            @NotNull AlertCondition condition,
            @NotNull @DecimalMin("0.01") @DecimalMax("10000000.00") BigDecimal targetPrice,
            @Size(max = 160) String note
    ) {
    }

    public record UpdateAlertRequest(
            AlertCondition condition,
            @DecimalMin("0.01") @DecimalMax("10000000.00") BigDecimal targetPrice,
            Boolean active,
            @Size(max = 160) String note
    ) {
    }

    public record PriceAlertDto(
            Long id,
            String symbol,
            String companyName,
            AlertCondition condition,
            BigDecimal targetPrice,
            CurrencyCode currency,
            boolean active,
            String note,
            boolean isDemoRule,
            Instant createdAt,
            Instant updatedAt
    ) {
    }

    public record ZelleConfigDto(
            boolean enabled,
            String businessDisplayName,
            String zelleHandle,
            String verificationNotice,
            Instant updatedAt
    ) {
    }

    public record UpdateZelleConfigRequest(
            boolean enabled,
            @NotBlank @Size(min = 2, max = 120) String businessDisplayName,
            @Size(max = 120) String zelleHandle,
            @NotBlank @Size(min = 10, max = 500) String verificationNotice
    ) {
    }

    public record CreateManualPaymentRequest(
            @NotNull SubscriptionTier planId,
            @NotBlank @Size(min = 4, max = 64) @Pattern(regexp = "^[a-zA-Z0-9\\-_]+$") String transferReference
    ) {
    }

    public record ReviewManualPaymentRequest(
            @NotNull PaymentRequestStatus status,
            @Size(max = 300) String reviewerNotes
    ) {
    }

    public record ManualPaymentRequestDto(
            Long id,
            String userUid,
            CountryCode country,
            CurrencyCode currency,
            SubscriptionTier planId,
            BigDecimal amountUsd,
            String transferReference,
            PaymentRequestStatus status,
            String reviewerNotes,
            Instant createdAt,
            Instant updatedAt
    ) {
    }

    public record AuditLogDto(
            Long id,
            String actorUid,
            String action,
            String resource,
            CountryCode country,
            AuditOutcome outcome,
            Instant createdAt
    ) {
    }
}
