package com.applettek.veylora.service;

import com.applettek.veylora.domain.entity.StockEntity;
import com.applettek.veylora.domain.enums.CountryCode;
import com.applettek.veylora.domain.enums.ExchangeCode;
import com.applettek.veylora.domain.enums.MarketDataSource;
import com.applettek.veylora.dto.VeyloraDtos.StockQuoteDto;
import com.applettek.veylora.exception.ApiException;
import com.applettek.veylora.market.MarketDataProvider;
import com.applettek.veylora.repository.StockRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

@Service
public class StockCatalogService {

    private final StockRepository stockRepository;
    private final MarketDataProvider marketDataProvider;

    public StockCatalogService(StockRepository stockRepository, MarketDataProvider marketDataProvider) {
        this.stockRepository = stockRepository;
        this.marketDataProvider = marketDataProvider;
    }

    @Transactional(readOnly = true)
    public List<StockQuoteDto> searchStocks(CountryCode market, ExchangeCode exchange, String query) {
        String normalizedQuery = (query == null || query.isBlank()) ? null : query.trim();
        return stockRepository.searchCatalog(market, exchange, normalizedQuery)
                .stream()
                .map(this::toQuoteDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public StockQuoteDto getStockDetails(String symbol) {
        StockEntity stock = findStockOrThrow(symbol);
        return toQuoteDto(stock);
    }

    @Transactional(readOnly = true)
    public StockEntity findStockOrThrow(String symbol) {
        return stockRepository.findBySymbolIgnoreCase(symbol.trim())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "STOCK_NOT_FOUND", "Stock symbol not found in catalog."));
    }

    public StockQuoteDto toQuoteDto(StockEntity stock) {
        MarketDataProvider.QuoteSnapshot quote = marketDataProvider.getLatestQuote(stock)
                .orElseGet(() -> new MarketDataProvider.QuoteSnapshot(
                        BigDecimal.ZERO,
                        BigDecimal.ZERO,
                        MarketDataSource.DEMO,
                        true,
                        Instant.now()
                ));

        return new StockQuoteDto(
                stock.getSymbol(),
                stock.getCompanyName(),
                stock.getMarket(),
                stock.getExchange(),
                stock.getSecondaryExchange(),
                stock.getCurrency(),
                quote.price(),
                quote.dailyChangePct(),
                quote.dataSource(),
                quote.isDemo() || stock.isDemoOnly(),
                quote.quotedAt(),
                stock.getSector(),
                stock.getHeadquarters(),
                stock.getMarketCapLabel(),
                stock.getSummary()
        );
    }
}
