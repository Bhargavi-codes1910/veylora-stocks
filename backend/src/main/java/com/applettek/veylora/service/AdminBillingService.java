package com.applettek.veylora.service;

import com.applettek.veylora.domain.entity.ManualPaymentRequestEntity;
import com.applettek.veylora.domain.entity.UserEntity;
import com.applettek.veylora.domain.entity.ZelleConfigEntity;
import com.applettek.veylora.domain.enums.*;
import com.applettek.veylora.dto.VeyloraDtos.*;
import com.applettek.veylora.exception.ApiException;
import com.applettek.veylora.repository.ManualPaymentRequestRepository;
import com.applettek.veylora.repository.UserRepository;
import com.applettek.veylora.repository.ZelleConfigRepository;
import com.applettek.veylora.security.VeyloraPrincipal;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
public class AdminBillingService {

    private static final short CONFIG_SINGLETON_ID = 1;

    private final ZelleConfigRepository zelleConfigRepository;
    private final ManualPaymentRequestRepository paymentRequestRepository;
    private final UserRepository userRepository;
    private final AuditLogService auditLogService;

    public AdminBillingService(
            ZelleConfigRepository zelleConfigRepository,
            ManualPaymentRequestRepository paymentRequestRepository,
            UserRepository userRepository,
            AuditLogService auditLogService
    ) {
        this.zelleConfigRepository = zelleConfigRepository;
        this.paymentRequestRepository = paymentRequestRepository;
        this.userRepository = userRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public ZelleConfigDto getPublicZelleInstructionsIfEnabled() {
        ZelleConfigEntity config = zelleConfigRepository.findById(CONFIG_SINGLETON_ID)
                .orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN, "ZELLE_DISABLED", "Manual US Zelle payments are currently disabled."));

        if (!config.isEnabled()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "ZELLE_DISABLED", "Manual US Zelle payments are currently disabled.");
        }
        return toConfigDto(config);
    }

    @Transactional(readOnly = true)
    public ZelleConfigDto getAdminZelleConfig() {
        return zelleConfigRepository.findById(CONFIG_SINGLETON_ID)
                .map(this::toConfigDto)
                .orElseGet(() -> new ZelleConfigDto(
                        false,
                        "APPLETTEK LLC",
                        "",
                        "Manual US Zelle payments are disabled until verified business onboarding completes.",
                        null
                ));
    }

    @Transactional
    public ZelleConfigDto updateZelleConfig(VeyloraPrincipal admin, UpdateZelleConfigRequest req) {
        if (req.enabled() && (req.zelleHandle() == null || req.zelleHandle().trim().length() < 3)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_ZELLE_HANDLE", "Verified business Zelle handle is required before enabling.");
        }

        ZelleConfigEntity entity = zelleConfigRepository.findById(CONFIG_SINGLETON_ID)
                .orElseGet(ZelleConfigEntity::new);
        entity.setId(CONFIG_SINGLETON_ID);
        entity.setEnabled(req.enabled());
        entity.setBusinessDisplayName(req.businessDisplayName().trim());
        entity.setZelleHandle(req.zelleHandle() == null ? "" : req.zelleHandle().trim());
        entity.setVerificationNotice(req.verificationNotice().trim());
        entity.setUpdatedByUid(admin.firebaseUid());

        ZelleConfigEntity saved = zelleConfigRepository.save(entity);
        auditLogService.record(admin.firebaseUid(), "ADMIN_ZELLE_CONFIG_UPDATED", "zelle_config/1", CountryCode.US, AuditOutcome.SUCCESS);
        return toConfigDto(saved);
    }

    @Transactional
    public ManualPaymentRequestDto submitManualRequest(VeyloraPrincipal principal, CreateManualPaymentRequest req) {
        ZelleConfigEntity config = zelleConfigRepository.findById(CONFIG_SINGLETON_ID)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "ZELLE_DISABLED", "Manual US Zelle payments are not enabled."));
        if (!config.isEnabled()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "ZELLE_DISABLED", "Manual US Zelle payments are not enabled.");
        }
        if (req.planId() == SubscriptionTier.FREE_PREVIEW) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_PLAN", "Select PRO or INSTITUTIONAL plan.");
        }

        UserEntity user = userRepository.findById(principal.userId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "User not found."));

        BigDecimal amountUsd = req.planId() == SubscriptionTier.PRO
                ? new BigDecimal("19.00")
                : new BigDecimal("59.00");

        ManualPaymentRequestEntity entity = new ManualPaymentRequestEntity();
        entity.setUser(user);
        entity.setCountry(CountryCode.US);
        entity.setCurrency(CurrencyCode.USD);
        entity.setPlanId(req.planId());
        entity.setAmountUsd(amountUsd);
        entity.setTransferReference(req.transferReference().trim());
        entity.setStatus(PaymentRequestStatus.PENDING_ADMIN_VERIFICATION);
        entity.setReviewerNotes("");

        ManualPaymentRequestEntity saved = paymentRequestRepository.save(entity);
        auditLogService.record(principal.firebaseUid(), "ZELLE_MANUAL_REQUEST_SUBMITTED", "manual_payment_requests/" + saved.getId(), CountryCode.US, AuditOutcome.PENDING);
        return toRequestDto(saved);
    }

    @Transactional(readOnly = true)
    public List<ManualPaymentRequestDto> listOwnRequests(VeyloraPrincipal principal) {
        return paymentRequestRepository.findByUserIdOrderByCreatedAtDesc(principal.userId())
                .stream()
                .map(this::toRequestDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ManualPaymentRequestDto> listAllRequests() {
        return paymentRequestRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(this::toRequestDto)
                .toList();
    }

    @Transactional
    public ManualPaymentRequestDto reviewRequest(VeyloraPrincipal admin, Long requestId, ReviewManualPaymentRequest req) {
        if (req.status() == PaymentRequestStatus.PENDING_ADMIN_VERIFICATION) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_DECISION", "Decision must be VERIFIED or REJECTED.");
        }

        ManualPaymentRequestEntity entity = paymentRequestRepository.findById(requestId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "PAYMENT_REQUEST_NOT_FOUND", "Manual payment request not found."));

        if (entity.getStatus() != PaymentRequestStatus.PENDING_ADMIN_VERIFICATION) {
            throw new ApiException(HttpStatus.CONFLICT, "ALREADY_REVIEWED", "This payment request has already been finalized.");
        }

        entity.setStatus(req.status());
        entity.setReviewerNotes(req.reviewerNotes() == null ? "" : req.reviewerNotes().trim());
        entity.setReviewedByUid(admin.firebaseUid());

        if (req.status() == PaymentRequestStatus.VERIFIED) {
            UserEntity customer = entity.getUser();
            customer.setSubscriptionTier(entity.getPlanId());
            customer.setSubscriptionStatus(SubscriptionStatus.ACTIVE);
            userRepository.save(customer);
        }

        ManualPaymentRequestEntity saved = paymentRequestRepository.save(entity);
        auditLogService.record(admin.firebaseUid(), "ADMIN_PAYMENT_" + req.status().name(), "manual_payment_requests/" + saved.getId(), CountryCode.US, AuditOutcome.SUCCESS);
        return toRequestDto(saved);
    }

    private ZelleConfigDto toConfigDto(ZelleConfigEntity c) {
        return new ZelleConfigDto(c.isEnabled(), c.getBusinessDisplayName(), c.getZelleHandle(), c.getVerificationNotice(), c.getUpdatedAt());
    }

    private ManualPaymentRequestDto toRequestDto(ManualPaymentRequestEntity r) {
        return new ManualPaymentRequestDto(
                r.getId(),
                r.getUser().getFirebaseUid(),
                r.getCountry(),
                r.getCurrency(),
                r.getPlanId(),
                r.getAmountUsd(),
                r.getTransferReference(),
                r.getStatus(),
                r.getReviewerNotes(),
                r.getCreatedAt(),
                r.getUpdatedAt()
        );
    }
}
