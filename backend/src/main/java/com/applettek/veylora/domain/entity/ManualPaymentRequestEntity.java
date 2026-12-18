package com.applettek.veylora.domain.entity;

import com.applettek.veylora.domain.enums.CountryCode;
import com.applettek.veylora.domain.enums.CurrencyCode;
import com.applettek.veylora.domain.enums.PaymentRequestStatus;
import com.applettek.veylora.domain.enums.SubscriptionTier;
import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "manual_payment_requests")
public class ManualPaymentRequestEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private UserEntity user;

    @Enumerated(EnumType.STRING)
    @Column(name = "country", nullable = false, length = 2)
    private CountryCode country = CountryCode.US;

    @Enumerated(EnumType.STRING)
    @Column(name = "currency", nullable = false, length = 3)
    private CurrencyCode currency = CurrencyCode.USD;

    @Enumerated(EnumType.STRING)
    @Column(name = "plan_id", nullable = false, length = 24)
    private SubscriptionTier planId;

    @Column(name = "amount_usd", nullable = false, precision = 10, scale = 2)
    private BigDecimal amountUsd;

    @Column(name = "transfer_reference", nullable = false, length = 64)
    private String transferReference;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 36)
    private PaymentRequestStatus status = PaymentRequestStatus.PENDING_ADMIN_VERIFICATION;

    @Column(name = "reviewer_notes", nullable = false, length = 300)
    private String reviewerNotes = "";

    @Column(name = "reviewed_by_uid", length = 128)
    private String reviewedByUid;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public UserEntity getUser() { return user; }
    public void setUser(UserEntity user) { this.user = user; }
    public CountryCode getCountry() { return country; }
    public void setCountry(CountryCode country) { this.country = country; }
    public CurrencyCode getCurrency() { return currency; }
    public void setCurrency(CurrencyCode currency) { this.currency = currency; }
    public SubscriptionTier getPlanId() { return planId; }
    public void setPlanId(SubscriptionTier planId) { this.planId = planId; }
    public BigDecimal getAmountUsd() { return amountUsd; }
    public void setAmountUsd(BigDecimal amountUsd) { this.amountUsd = amountUsd; }
    public String getTransferReference() { return transferReference; }
    public void setTransferReference(String transferReference) { this.transferReference = transferReference; }
    public PaymentRequestStatus getStatus() { return status; }
    public void setStatus(PaymentRequestStatus status) { this.status = status; }
    public String getReviewerNotes() { return reviewerNotes; }
    public void setReviewerNotes(String reviewerNotes) { this.reviewerNotes = reviewerNotes; }
    public String getReviewedByUid() { return reviewedByUid; }
    public void setReviewedByUid(String reviewedByUid) { this.reviewedByUid = reviewedByUid; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
