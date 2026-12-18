package com.applettek.veylora.security;

import com.applettek.veylora.domain.entity.UserEntity;
import com.applettek.veylora.service.UserSyncService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.lang.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

@Component
public class FirebaseTokenFilter extends OncePerRequestFilter {

    private static final String BEARER_PREFIX = "Bearer ";

    private final FirebaseTokenVerifier tokenVerifier;
    private final UserSyncService userSyncService;

    public FirebaseTokenFilter(FirebaseTokenVerifier tokenVerifier, UserSyncService userSyncService) {
        this.tokenVerifier = tokenVerifier;
        this.userSyncService = userSyncService;
    }

    @Override
    protected void doFilterInternal(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull FilterChain filterChain
    ) throws ServletException, IOException {
        String authHeader = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (authHeader == null || !authHeader.startsWith(BEARER_PREFIX)) {
            filterChain.doFilter(request, response);
            return;
        }

        String idToken = authHeader.substring(BEARER_PREFIX.length()).trim();
        if (idToken.isEmpty() || idToken.length() > 8192) {
            SecurityContextHolder.clearContext();
            filterChain.doFilter(request, response);
            return;
        }

        try {
            FirebaseTokenVerifier.VerifiedFirebaseToken verified = tokenVerifier.verify(idToken);
            if (!verified.emailVerified()) {
                SecurityContextHolder.clearContext();
                response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                response.setContentType("application/json");
                response.getWriter().write("{\"error\":\"EMAIL_NOT_VERIFIED\",\"message\":\"Verify your email address before accessing protected APIs.\"}");
                return;
            }

            UserEntity user = userSyncService.syncVerifiedUser(verified);
            VeyloraPrincipal principal = new VeyloraPrincipal(
                    user.getId(),
                    user.getFirebaseUid(),
                    user.getEmail(),
                    user.isEmailVerified(),
                    user.getRole()
            );

            List<SimpleGrantedAuthority> authorities = List.of(
                    new SimpleGrantedAuthority("ROLE_" + user.getRole().name())
            );

            UsernamePasswordAuthenticationToken authentication =
                    new UsernamePasswordAuthenticationToken(principal, null, authorities);
            SecurityContextHolder.getContext().setAuthentication(authentication);
        } catch (FirebaseTokenVerifier.InvalidFirebaseTokenException ex) {
            SecurityContextHolder.clearContext();
        }

        filterChain.doFilter(request, response);
    }
}
