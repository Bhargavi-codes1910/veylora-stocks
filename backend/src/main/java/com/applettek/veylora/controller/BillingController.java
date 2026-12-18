package com.applettek.veylora.controller;

import com.applettek.veylora.dto.VeyloraDtos.CreateManualPaymentRequest;
import com.applettek.veylora.dto.VeyloraDtos.ManualPaymentRequestDto;
import com.applettek.veylora.dto.VeyloraDtos.ZelleConfigDto;
import com.applettek.veylora.security.VeyloraPrincipal;
import com.applettek.veylora.service.AdminBillingService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/billing")
@Tag(name = "Billing Readiness & Manual US Zelle")
public class BillingController {

    private final AdminBillingService billingService;

    public BillingController(AdminBillingService billingService) {
        this.billingService = billingService;
    }

    @GetMapping("/readiness")
    @Operation(summary = "Check gateway readiness (live automated billing remains disabled in MVP)")
    public Map<String, Object> readiness() {
        return Map.of(
                "livePaymentsEnabled", false,
                "usRecurringProvider", "Stripe (Evaluated — Disabled Pending Verification)",
                "indiaRecurringProvider", "Razorpay (Evaluated — Disabled Pending Verification)",
                "zellePolicy", "Manual US verification only; recurring billing unsupported; disabled until explicitly enabled by ADMIN."
        );
    }

    @GetMapping("/zelle-instructions")
    @Operation(summary = "Get business Zelle instructions if explicitly enabled by an administrator")
    public ZelleConfigDto getZelleInstructions() {
        return billingService.getPublicZelleInstructionsIfEnabled();
    }

    @PostMapping("/zelle-requests")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Submit a US manual Zelle verification reference (never auto-activates subscription)")
    public ManualPaymentRequestDto submitZelleRequest(
            @AuthenticationPrincipal VeyloraPrincipal principal,
            @Valid @RequestBody CreateManualPaymentRequest req
    ) {
        return billingService.submitManualRequest(principal, req);
    }

    @GetMapping("/zelle-requests/me")
    @Operation(summary = "List manual payment verification requests submitted by the authenticated user")
    public List<ManualPaymentRequestDto> listMyRequests(@AuthenticationPrincipal VeyloraPrincipal principal) {
        return billingService.listOwnRequests(principal);
    }
}
