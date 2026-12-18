package com.applettek.veylora.controller;

import com.applettek.veylora.dto.VeyloraDtos.AuditLogDto;
import com.applettek.veylora.dto.VeyloraDtos.UpdateUserPreferencesRequest;
import com.applettek.veylora.dto.VeyloraDtos.UserProfileDto;
import com.applettek.veylora.security.VeyloraPrincipal;
import com.applettek.veylora.service.AuditLogService;
import com.applettek.veylora.service.UserSyncService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/users/me")
@Tag(name = "Authenticated User Profile & Audit")
public class UserController {

    private final UserSyncService userSyncService;
    private final AuditLogService auditLogService;

    public UserController(UserSyncService userSyncService, AuditLogService auditLogService) {
        this.userSyncService = userSyncService;
        this.auditLogService = auditLogService;
    }

    @GetMapping
    @Operation(summary = "Retrieve authenticated user profile")
    public UserProfileDto getMe(@AuthenticationPrincipal VeyloraPrincipal principal) {
        return userSyncService.toDto(userSyncService.getByIdOrThrow(principal.userId()));
    }

    @PutMapping
    @Operation(summary = "Update regional preferences and MFA posture for authenticated user")
    public UserProfileDto updateMe(
            @AuthenticationPrincipal VeyloraPrincipal principal,
            @Valid @RequestBody UpdateUserPreferencesRequest req
    ) {
        return userSyncService.updateOwnPreferences(principal.userId(), req);
    }

    @GetMapping("/audit-logs")
    @Operation(summary = "List personal security audit events for authenticated user")
    public List<AuditLogDto> getOwnAuditLogs(@AuthenticationPrincipal VeyloraPrincipal principal) {
        return auditLogService.findForActor(principal.firebaseUid(), 25);
    }
}
