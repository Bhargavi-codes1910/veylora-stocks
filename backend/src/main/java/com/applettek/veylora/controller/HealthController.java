package com.applettek.veylora.controller;

import com.applettek.veylora.market.MarketDataProvider;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "Health & Market Schedules")
public class HealthController {

    private final MarketDataProvider marketDataProvider;

    public HealthController(MarketDataProvider marketDataProvider) {
        this.marketDataProvider = marketDataProvider;
    }

    @GetMapping("/health")
    @Operation(summary = "Service readiness and market-data feed mode")
    public Map<String, Object> health() {
        return Map.of(
                "ok", true,
                "service", "veylora-backend",
                "liveMarketDataEnabled", marketDataProvider.isLiveFeed(),
                "dataSource", marketDataProvider.getDataSource().name(),
                "livePaymentsEnabled", false
        );
    }

    @GetMapping("/markets/schedules")
    @Operation(summary = "Authoritative exchange schedules for India (NSE/BSE) and USA (NASDAQ/NYSE)")
    public Map<String, Object> marketSchedules() {
        return Map.of(
                "liveMarketDataEnabled", marketDataProvider.isLiveFeed(),
                "notice", marketDataProvider.isLiveFeed()
                        ? "Authorized market data provider active."
                        : "Demonstration mode active. Production exchange price feeds remain disabled until authorized licensing is configured.",
                "regions", Map.of(
                        "IN", Map.of(
                                "countryCode", "IN",
                                "countryName", "India",
                                "currency", "INR",
                                "timezone", "Asia/Kolkata",
                                "exchanges", List.of(
                                        Map.of("code", "NSE", "session", "09:15 - 15:30 IST", "days", "Mon - Fri"),
                                        Map.of("code", "BSE", "session", "09:15 - 15:30 IST", "days", "Mon - Fri")
                                )
                        ),
                        "US", Map.of(
                                "countryCode", "US",
                                "countryName", "United States",
                                "currency", "USD",
                                "timezone", "America/New_York",
                                "exchanges", List.of(
                                        Map.of("code", "NYSE", "session", "09:30 - 16:00 ET", "days", "Mon - Fri"),
                                        Map.of("code", "NASDAQ", "session", "09:30 - 16:00 ET", "days", "Mon - Fri")
                                )
                        )
                )
        );
    }
}
