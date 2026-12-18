package com.applettek.veylora.controller;

import com.applettek.veylora.dto.VeyloraDtos.*;
import com.applettek.veylora.security.VeyloraPrincipal;
import com.applettek.veylora.service.AdminBillingService;
import com.applettek.veylora.service.AuditLogService;
import com.applettek.veylora.service.UserSyncService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin")
@Tag(name = "Admin & Support Governance")
public class AdminController {

    private final UserSyncService userSyncService;
    private final AdminBillingService billingService;
    private final AuditLogService auditLogService;

    public AdminController(
            UserSyncService userSyncService,
            AdminBillingService billingService,
            AuditLogService auditLogService
    ) {
        this.userSyncService = userSyncService;
        this.billingService = billingService;
        this.auditLogService = auditLogService;
    }

    @GetMapping("/users")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPPORT')")
    @Operation(summary = "List user accounts (ADMIN and SUPPORT)")
    public List<UserProfileDto> listUsers() {
        return userSyncService.listAllUsers();
    }

    @PatchMapping("/users/{userId}/role")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Update user RBAC role (ADMIN only)")
    public UserProfileDto updateRole(
            @AuthenticationPrincipal VeyloraPrincipal admin,
            @PathVariable Long userId,
            @Valid @RequestBody UpdateUserRoleRequest req
    ) {
        return userSyncService.updateUserRole(admin.firebaseUid(), userId, req.role());
    }

    @GetMapping("/zelle-config")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Inspect US business Zelle configuration (ADMIN only)")
    public ZelleConfigDto getZelleConfig() {
        return billingService.getAdminZelleConfig();
    }

    @PutMapping("/zelle-config")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Configure and enable/disable US business Zelle manual payments (ADMIN only)")
    public ZelleConfigDto updateZelleConfig(
            @AuthenticationPrincipal VeyloraPrincipal admin,
            @Valid @RequestBody UpdateZelleConfigRequest req
    ) {
        return billingService.updateZelleConfig(admin, req);
    }

    @GetMapping("/manual-payments")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPPORT')")
    @Operation(summary = "List US manual Zelle verification queue (ADMIN and SUPPORT)")
    public List<ManualPaymentRequestDto> listManualPayments() {
        return billingService.listAllRequests();
    }

    @PatchMapping("/manual-payments/{requestId}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Verify or reject a US manual Zelle payment request (ADMIN only)")
    public ManualPaymentRequestDto reviewManualPayment(
            @AuthenticationPrincipal VeyloraPrincipal admin,
            @PathVariable Long requestId,
            @Valid @RequestBody ReviewManualPaymentRequest req
    ) {
        return billingService.reviewRequest(admin, requestId, req);
    }

    @GetMapping("/audit-logs")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPPORT')")
    @Operation(summary = "Inspect recent security audit logs (ADMIN and SUPPORT)")
    public List<AuditLogDto> listAuditLogs() {
        return auditLogService.findRecentAll(50);
    }
}
