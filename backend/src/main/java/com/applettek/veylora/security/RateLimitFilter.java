package com.applettek.veylora.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.lang.NonNull;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Sliding-window per-IP rate limiter.
 *
 * NOTE: Initial MVP implementation uses bounded in-memory ConcurrentHashMap storage per Cloud Run instance.
 * For horizontal multi-instance production scaling, back this filter with Redis (Memorystore)
 * and Google Cloud Armor WAF rate-limiting policies at the load balancer edge.
 */
@Component
public class RateLimitFilter extends OncePerRequestFilter {

    private static final int MAX_TRACKED_KEYS = 10_000;

    private final int generalLimitPerMinute;
    private final int sensitiveLimitPerMinute;
    private final Map<String, WindowCounter> counters = new ConcurrentHashMap<>();

    public RateLimitFilter(
            @Value("${veylora.security.rate-limit-per-minute:90}") int generalLimitPerMinute,
            @Value("${veylora.security.rate-limit-auth-per-minute:20}") int sensitiveLimitPerMinute
    ) {
        this.generalLimitPerMinute = generalLimitPerMinute;
        this.sensitiveLimitPerMinute = sensitiveLimitPerMinute;
    }

    @Override
    protected void doFilterInternal(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull FilterChain filterChain
    ) throws ServletException, IOException {
        String path = request.getRequestURI();
        if (path.startsWith("/actuator/health")) {
            filterChain.doFilter(request, response);
            return;
        }

        boolean isSensitive = path.startsWith("/api/v1/admin") || path.startsWith("/api/v1/billing");
        int limit = isSensitive ? sensitiveLimitPerMinute : generalLimitPerMinute;
        String bucket = isSensitive ? "sensitive" : "general";

        String clientIp = extractClientIp(request);
        String key = bucket + ":" + clientIp;
        long nowMillis = Instant.now().toEpochMilli();

        if (counters.size() > MAX_TRACKED_KEYS) {
            counters.entrySet().removeIf(entry -> entry.getValue().expiresAtMillis <= nowMillis);
        }

        WindowCounter counter = counters.compute(key, (k, existing) -> {
            if (existing == null || existing.expiresAtMillis <= nowMillis) {
                return new WindowCounter(nowMillis + 60_000L, new AtomicInteger(1));
            }
            existing.count.incrementAndGet();
            return existing;
        });

        int currentCount = counter.count.get();
        int remaining = Math.max(0, limit - currentCount);
        response.setHeader("X-RateLimit-Limit", String.valueOf(limit));
        response.setHeader("X-RateLimit-Remaining", String.valueOf(remaining));

        if (currentCount > limit) {
            long retryAfterSec = Math.max(1L, (counter.expiresAtMillis - nowMillis) / 1000L);
            response.setHeader("Retry-After", String.valueOf(retryAfterSec));
            response.setStatus(429);
            response.setContentType("application/json");
            response.getWriter().write("{\"error\":\"RATE_LIMITED\",\"message\":\"Too many requests. Please wait before retrying.\"}");
            return;
        }

        filterChain.doFilter(request, response);
    }

    private String extractClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr() != null ? request.getRemoteAddr() : "unknown";
    }

    private record WindowCounter(long expiresAtMillis, AtomicInteger count) {
    }
}
