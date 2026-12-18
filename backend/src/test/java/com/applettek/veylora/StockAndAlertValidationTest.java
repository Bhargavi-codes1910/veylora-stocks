package com.applettek.veylora;

import com.applettek.veylora.domain.entity.StockEntity;
import com.applettek.veylora.domain.entity.StockQuoteEntity;
import com.applettek.veylora.domain.enums.CountryCode;
import com.applettek.veylora.domain.enums.CurrencyCode;
import com.applettek.veylora.domain.enums.ExchangeCode;
import com.applettek.veylora.domain.enums.MarketDataSource;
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
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.Instant;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class StockAndAlertValidationTest {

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
    void setUp() throws InvalidFirebaseTokenException {
        watchlistRepository.deleteAll();
        priceAlertRepository.deleteAll();
        manualPaymentRequestRepository.deleteAll();
        auditLogRepository.deleteAll();
        stockQuoteRepository.deleteAll();
        stockRepository.deleteAll();
        userRepository.deleteAll();

        StockEntity reliance = new StockEntity();
        reliance.setSymbol("RELIANCE");
        reliance.setCompanyName("Reliance Industries");
        reliance.setMarket(CountryCode.IN);
        reliance.setExchange(ExchangeCode.NSE);
        reliance.setSecondaryExchange(ExchangeCode.BSE);
        reliance.setCurrency(CurrencyCode.INR);
        reliance.setSector("Energy & Digital Services");
        reliance.setHeadquarters("Mumbai, India");
        reliance.setMarketCapLabel("Demo Large Cap");
        reliance.setSummary("Reliance Industries demonstration equity.");
        reliance.setDemoOnly(true);
        reliance = stockRepository.save(reliance);

        StockQuoteEntity inrQuote = new StockQuoteEntity();
        inrQuote.setStock(reliance);
        inrQuote.setPrice(new BigDecimal("2945.2500"));
        inrQuote.setDailyChangePct(new BigDecimal("0.8400"));
        inrQuote.setDataSource(MarketDataSource.DEMO);
        inrQuote.setDemo(true);
        inrQuote.setQuotedAt(Instant.now());
        stockQuoteRepository.save(inrQuote);

        when(tokenVerifier.verify("user-a-token"))
                .thenReturn(new VerifiedFirebaseToken("uid-a", "usera@example.com", true, "User A"));
        when(tokenVerifier.verify("user-b-token"))
                .thenReturn(new VerifiedFirebaseToken("uid-b", "userb@example.com", true, "User B"));
    }

    @Test
    void stockFilteringMarksAllQuotesAsDemoOnly() throws Exception {
        mockMvc.perform(get("/api/v1/stocks")
                        .param("market", "IN")
                        .param("exchange", "NSE")
                        .param("q", "RELIANCE"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].symbol").value("RELIANCE"))
                .andExpect(jsonPath("$[0].currency").value("INR"))
                .andExpect(jsonPath("$[0].dataSource").value("DEMO"))
                .andExpect(jsonPath("$[0].isDemo").value(true));
    }

    @Test
    void watchlistAndAlertsEnforceValidationAndOwnershipIsolation() throws Exception {
        // Watchlist add & list for User A
        mockMvc.perform(post("/api/v1/watchlist/RELIANCE")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer user-a-token"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.symbol").value("RELIANCE"))
                .andExpect(jsonPath("$.isDemo").value(true));

        // Invalid alert target price rejected with 400 VALIDATION_ERROR
        mockMvc.perform(post("/api/v1/alerts")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer user-a-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"symbol\":\"RELIANCE\",\"condition\":\"ABOVE\",\"targetPrice\":-5}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));

        // Valid alert created by User A
        String createResponse = mockMvc.perform(post("/api/v1/alerts")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer user-a-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"symbol\":\"RELIANCE\",\"condition\":\"ABOVE\",\"targetPrice\":3100.00,\"note\":\"Breakout watch\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.symbol").value("RELIANCE"))
                .andExpect(jsonPath("$.isDemoRule").value(true))
                .andReturn()
                .getResponse()
                .getContentAsString();

        // Extract alert ID cleanly without external parser dependencies
        String idToken = createResponse.split("\"id\":")[1].split(",")[0].trim();

        // User B must not modify or delete User A's alert
        mockMvc.perform(patch("/api/v1/alerts/" + idToken)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer user-b-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"active\":false}"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("ALERT_NOT_FOUND"));

        mockMvc.perform(delete("/api/v1/alerts/" + idToken)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer user-b-token"))
                .andExpect(status().isNotFound());

        // User A can delete their own alert
        mockMvc.perform(delete("/api/v1/alerts/" + idToken)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer user-a-token"))
                .andExpect(status().isNoContent());
    }
}
