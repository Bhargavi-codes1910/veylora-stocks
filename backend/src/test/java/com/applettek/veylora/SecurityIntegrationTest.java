package com.applettek.veylora;

import com.applettek.veylora.domain.entity.StockEntity;
import com.applettek.veylora.domain.entity.StockQuoteEntity;
import com.applettek.veylora.domain.entity.UserEntity;
import com.applettek.veylora.domain.enums.CountryCode;
import com.applettek.veylora.domain.enums.CurrencyCode;
import com.applettek.veylora.domain.enums.ExchangeCode;
import com.applettek.veylora.domain.enums.MarketDataSource;
import com.applettek.veylora.domain.enums.UserRole;
import com.applettek.veylora.repository.*;
import com.applettek.veylora.security.FirebaseTokenVerifier;
import com.applettek.veylora.security.FirebaseTokenVerifier.InvalidFirebaseTokenException;
import com.applettek.veylora.security.FirebaseTokenVerifier.VerifiedFirebaseToken;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.HttpHeaders;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.Instant;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SecurityIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private FirebaseTokenVerifier tokenVerifier;

    @Autowired
    private WatchlistRepository watchlistRepository;

    @Autowired
    private PriceAlertRepository priceAlertRepository;

    @Autowired
    private ManualPaymentRequestRepository manualPaymentRequestRepository;

    @Autowired
    private SecurityAuditLogRepository auditLogRepository;

    @Autowired
    private StockQuoteRepository stockQuoteRepository;

    @Autowired
    private StockRepository stockRepository;

    @Autowired
    private UserRepository userRepository;

    @BeforeEach
    void setUp() {
        watchlistRepository.deleteAll();
        priceAlertRepository.deleteAll();
        manualPaymentRequestRepository.deleteAll();
        auditLogRepository.deleteAll();
        stockQuoteRepository.deleteAll();
        stockRepository.deleteAll();
        userRepository.deleteAll();

        StockEntity apple = new StockEntity();
        apple.setSymbol("AAPL");
        apple.setCompanyName("Apple Inc.");
        apple.setMarket(CountryCode.US);
        apple.setExchange(ExchangeCode.NASDAQ);
        apple.setCurrency(CurrencyCode.USD);
        apple.setSector("Consumer Technology");
        apple.setHeadquarters("Cupertino, CA");
        apple.setMarketCapLabel("Demo Large Cap");
        apple.setSummary("Apple Inc. demonstration catalog record.");
        apple.setDemoOnly(true);
        apple = stockRepository.save(apple);

        StockQuoteEntity quote = new StockQuoteEntity();
        quote.setStock(apple);
        quote.setPrice(new BigDecimal("224.5000"));
        quote.setDailyChangePct(new BigDecimal("1.1500"));
        quote.setDataSource(MarketDataSource.DEMO);
        quote.setDemo(true);
        quote.setQuotedAt(Instant.now());
        stockQuoteRepository.save(quote);

        UserEntity adminUser = new UserEntity();
        adminUser.setFirebaseUid("uid-admin-1");
        adminUser.setEmail("admin@applettek.test");
        adminUser.setEmailVerified(true);
        adminUser.setDisplayName("Veylora Admin");
        adminUser.setRole(UserRole.ADMIN);
        userRepository.save(adminUser);
    }

    @Test
    void publicHealthAndStockExplorerEndpointsAreAccessibleWithoutAuth() throws Exception {
        mockMvc.perform(get("/api/v1/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ok").value(true))
                .andExpect(jsonPath("$.liveMarketDataEnabled").value(false))
                .andExpect(jsonPath("$.dataSource").value("DEMO"))
                .andExpect(jsonPath("$.livePaymentsEnabled").value(false));

        mockMvc.perform(get("/api/v1/stocks"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].symbol").value("AAPL"))
                .andExpect(jsonPath("$[0].isDemo").value(true));

        mockMvc.perform(get("/api/v1/markets/schedules"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.liveMarketDataEnabled").value(false));
    }

    @Test
    void protectedRoutesRejectUnauthenticatedAndInvalidTokenRequests() throws Exception {
        mockMvc.perform(get("/api/v1/watchlist"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error").value("UNAUTHORIZED"));

        mockMvc.perform(get("/api/v1/alerts"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/v1/users/me"))
                .andExpect(status().isUnauthorized());

        when(tokenVerifier.verify("bad-token"))
                .thenThrow(new InvalidFirebaseTokenException("Invalid token"));

        mockMvc.perform(get("/api/v1/users/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer bad-token"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void unverifiedFirebaseEmailIsBlockedWith403EmailNotVerified() throws Exception {
        when(tokenVerifier.verify("unverified-token"))
                .thenReturn(new VerifiedFirebaseToken("uid-unverified", "unverified@example.com", false, "New User"));

        mockMvc.perform(get("/api/v1/watchlist")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer unverified-token"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("EMAIL_NOT_VERIFIED"));
    }

    @Test
    void verifiedUserCanAccessWatchlistButCannotAccessAdminRoutes() throws Exception {
        when(tokenVerifier.verify("user-token"))
                .thenReturn(new VerifiedFirebaseToken("uid-user-1", "investor@example.com", true, "Priya Sharma"));

        mockMvc.perform(get("/api/v1/watchlist")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer user-token"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/admin/users")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer user-token"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("FORBIDDEN"));
    }

    @Test
    void verifiedAdminCanAccessAdminUsersEndpoint() throws Exception {
        when(tokenVerifier.verify("admin-token"))
                .thenReturn(new VerifiedFirebaseToken("uid-admin-1", "admin@applettek.test", true, "Veylora Admin"));

        mockMvc.perform(get("/api/v1/admin/users")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer admin-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].email").value("admin@applettek.test"))
                .andExpect(jsonPath("$[0].role").value("ADMIN"));
    }
}
