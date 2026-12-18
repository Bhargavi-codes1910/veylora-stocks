package com.applettek.veylora.security;

import com.applettek.veylora.domain.enums.UserRole;

public record VeyloraPrincipal(
        Long userId,
        String firebaseUid,
        String email,
        boolean emailVerified,
        UserRole role
) {
}
