package com.applettek.veylora.service;

import com.applettek.veylora.domain.entity.UserEntity;
import com.applettek.veylora.domain.enums.AuditOutcome;
import com.applettek.veylora.domain.enums.CountryCode;
import com.applettek.veylora.domain.enums.CurrencyCode;
import com.applettek.veylora.domain.enums.UserRole;
import com.applettek.veylora.dto.VeyloraDtos.UpdateUserPreferencesRequest;
import com.applettek.veylora.dto.VeyloraDtos.UserProfileDto;
import com.applettek.veylora.exception.ApiException;
import com.applettek.veylora.repository.UserRepository;
import com.applettek.veylora.security.FirebaseTokenVerifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class UserSyncService {

    private final UserRepository userRepository;
    private final AuditLogService auditLogService;
    private final String bootstrapAdminEmail;

    public UserSyncService(
            UserRepository userRepository,
            AuditLogService auditLogService,
            @Value("${veylora.firebase.bootstrap-admin-email:}") String bootstrapAdminEmail
    ) {
        this.userRepository = userRepository;
        this.auditLogService = auditLogService;
        this.bootstrapAdminEmail = bootstrapAdminEmail == null ? "" : bootstrapAdminEmail.trim().toLowerCase();
    }

    @Transactional
    public UserEntity syncVerifiedUser(FirebaseTokenVerifier.VerifiedFirebaseToken token) {
        return userRepository.findByFirebaseUid(token.uid())
                .map(existing -> {
                    if (!existing.isEmailVerified() && token.emailVerified()) {
                        existing.setEmailVerified(true);
                        userRepository.save(existing);
                    }
                    return existing;
                })
                .orElseGet(() -> {
                    UserEntity created = new UserEntity();
                    created.setFirebaseUid(token.uid());
                    String email = token.email() != null ? token.email().trim().toLowerCase() : token.uid() + "@veylora.local";
                    created.setEmail(email);
                    created.setEmailVerified(token.emailVerified());
                    String name = token.displayName() != null && token.displayName().trim().length() >= 2
                            ? token.displayName().trim()
                            : "Veylora Member";
                    created.setDisplayName(name.substring(0, Math.min(name.length(), 100)));

                    boolean isBootstrapAdmin = !bootstrapAdminEmail.isEmpty()
                            && token.emailVerified()
                            && email.equals(bootstrapAdminEmail);
                    created.setRole(isBootstrapAdmin ? UserRole.ADMIN : UserRole.USER);
                    UserEntity saved = userRepository.save(created);
                    auditLogService.record(saved.getFirebaseUid(), "USER_PROVISIONED", "users/" + saved.getId(), saved.getCountry(), AuditOutcome.SUCCESS);
                    return saved;
                });
    }

    @Transactional(readOnly = true)
    public UserEntity getByIdOrThrow(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "User account not found."));
    }

    @Transactional
    public UserProfileDto updateOwnPreferences(Long userId, UpdateUserPreferencesRequest req) {
        UserEntity user = getByIdOrThrow(userId);
        user.setDisplayName(req.displayName().trim());
        user.setCountry(req.country());
        user.setCurrency(req.country() == CountryCode.IN ? CurrencyCode.INR : CurrencyCode.USD);
        user.setTimezone(req.timezone().trim());
        user.setMfaStatus(req.mfaStatus());
        UserEntity saved = userRepository.save(user);
        auditLogService.record(saved.getFirebaseUid(), "PROFILE_UPDATED", "users/" + saved.getId(), saved.getCountry(), AuditOutcome.SUCCESS);
        return toDto(saved);
    }

    @Transactional
    public UserProfileDto updateUserRole(String adminUid, Long targetUserId, UserRole newRole) {
        UserEntity target = getByIdOrThrow(targetUserId);
        target.setRole(newRole);
        UserEntity saved = userRepository.save(target);
        auditLogService.record(adminUid, "ADMIN_ROLE_UPDATED_" + newRole.name(), "users/" + targetUserId, saved.getCountry(), AuditOutcome.SUCCESS);
        return toDto(saved);
    }

    @Transactional(readOnly = true)
    public List<UserProfileDto> listAllUsers() {
        return userRepository.findAll().stream().map(this::toDto).toList();
    }

    public UserProfileDto toDto(UserEntity user) {
        return new UserProfileDto(
                user.getId(),
                user.getFirebaseUid(),
                user.getEmail(),
                user.isEmailVerified(),
                user.getDisplayName(),
                user.getCountry(),
                user.getCurrency(),
                user.getTimezone(),
                user.getRole(),
                user.getSubscriptionTier(),
                user.getSubscriptionStatus(),
                user.getMfaStatus()
        );
    }
}
