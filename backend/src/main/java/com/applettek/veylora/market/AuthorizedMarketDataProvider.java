package com.applettek.veylora.market;

import com.applettek.veylora.domain.entity.StockEntity;
import com.applettek.veylora.domain.enums.MarketDataSource;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

import java.util.Optional;

/**
 * Authorized licensed market-data provider adapter (India NSE/BSE & USA NASDAQ/NYSE).
 * Activated only when `veylora.market-data.live-enabled=true` and an authorized API key
 * is injected via Google Cloud Secret Manager (`MARKET_DATA_API_KEY`).
 * Never scrapes exchange websites.
 */
@Service
@ConditionalOnProperty(name = "veylora.market-data.live-enabled", havingValue = "true")
public class AuthorizedMarketDataProvider implements MarketDataProvider {

    private final String providerName;
    private final String apiKey;

    public AuthorizedMarketDataProvider(
            @Value("${veylora.market-data.provider-name:NONE}") String providerName,
            @Value("${veylora.market-data.api-key:}") String apiKey
    ) {
        if (apiKey == null || apiKey.isBlank()) {
            throw new IllegalStateException("MARKET_DATA_API_KEY must be configured via Secret Manager when live market data is enabled.");
        }
        this.providerName = providerName;
        this.apiKey = apiKey;
    }

    @Override
    public Optional<QuoteSnapshot> getLatestQuote(StockEntity stock) {
        // Placeholder integration hook for licensed market-data REST client (e.g. Twelve Data, Polygon, or NSE/BSE vendor).
        // Returns empty until vendor client SDK and exchange agreements are provisioned.
        return Optional.empty();
    }

    @Override
    public boolean isLiveFeed() {
        return true;
    }

    @Override
    public MarketDataSource getDataSource() {
        return MarketDataSource.AUTHORIZED_PROVIDER;
    }

    public String getProviderName() {
        return providerName;
    }
}
