package com.applettek.veylora.market;

import com.applettek.veylora.domain.entity.StockEntity;
import com.applettek.veylora.domain.entity.StockQuoteEntity;
import com.applettek.veylora.domain.enums.MarketDataSource;
import com.applettek.veylora.repository.StockQuoteRepository;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
@ConditionalOnProperty(name = "veylora.market-data.live-enabled", havingValue = "false", matchIfMissing = true)
public class DemoMarketDataProvider implements MarketDataProvider {

    private final StockQuoteRepository quoteRepository;

    public DemoMarketDataProvider(StockQuoteRepository quoteRepository) {
        this.quoteRepository = quoteRepository;
    }

    @Override
    public Optional<QuoteSnapshot> getLatestQuote(StockEntity stock) {
        return quoteRepository.findTopByStockIdOrderByQuotedAtDesc(stock.getId())
                .map(this::toSnapshot);
    }

    @Override
    public boolean isLiveFeed() {
        return false;
    }

    @Override
    public MarketDataSource getDataSource() {
        return MarketDataSource.DEMO;
    }

    private QuoteSnapshot toSnapshot(StockQuoteEntity entity) {
        return new QuoteSnapshot(
                entity.getPrice(),
                entity.getDailyChangePct(),
                MarketDataSource.DEMO,
                true,
                entity.getQuotedAt()
        );
    }
}
