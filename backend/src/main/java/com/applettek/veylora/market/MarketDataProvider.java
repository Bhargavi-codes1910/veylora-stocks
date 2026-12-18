package com.applettek.veylora.market;

import com.applettek.veylora.domain.entity.StockEntity;
import com.applettek.veylora.domain.enums.MarketDataSource;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Optional;

public interface MarketDataProvider {

    Optional<QuoteSnapshot> getLatestQuote(StockEntity stock);

    boolean isLiveFeed();

    MarketDataSource getDataSource();

    record QuoteSnapshot(
            BigDecimal price,
            BigDecimal dailyChangePct,
            MarketDataSource dataSource,
            boolean isDemo,
            Instant quotedAt
    ) {
    }
}
