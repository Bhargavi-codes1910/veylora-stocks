package com.applettek.veylora.service;

import com.applettek.veylora.domain.entity.StockEntity;
import com.applettek.veylora.domain.entity.UserEntity;
import com.applettek.veylora.domain.entity.WatchlistEntity;
import com.applettek.veylora.domain.enums.AuditOutcome;
import com.applettek.veylora.dto.VeyloraDtos.StockQuoteDto;
import com.applettek.veylora.dto.VeyloraDtos.WatchlistItemDto;
import com.applettek.veylora.exception.ApiException;
import com.applettek.veylora.repository.WatchlistRepository;
import com.applettek.veylora.security.VeyloraPrincipal;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class WatchlistService {

    private final WatchlistRepository watchlistRepository;
    private final UserSyncService userSyncService;
    private final StockCatalogService stockCatalogService;
    private final AuditLogService auditLogService;

    public WatchlistService(
            WatchlistRepository watchlistRepository,
            UserSyncService userSyncService,
            StockCatalogService stockCatalogService,
            AuditLogService auditLogService
    ) {
        this.watchlistRepository = watchlistRepository;
        this.userSyncService = userSyncService;
        this.stockCatalogService = stockCatalogService;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public List<WatchlistItemDto> getUserWatchlist(VeyloraPrincipal principal) {
        return watchlistRepository.findByUserIdOrderByCreatedAtDesc(principal.userId())
                .stream()
                .map(entry -> {
                    StockQuoteDto quote = stockCatalogService.toQuoteDto(entry.getStock());
                    return new WatchlistItemDto(
                            quote.symbol(),
                            quote.companyName(),
                            quote.market(),
                            quote.exchange(),
                            quote.currency(),
                            quote.price(),
                            quote.dailyChangePct(),
                            quote.isDemo(),
                            entry.getCreatedAt()
                    );
                })
                .toList();
    }

    @Transactional
    public WatchlistItemDto addSymbol(VeyloraPrincipal principal, String symbol) {
        UserEntity user = userSyncService.getByIdOrThrow(principal.userId());
        StockEntity stock = stockCatalogService.findStockOrThrow(symbol);

        WatchlistEntity entity = watchlistRepository
                .findByUserIdAndStockSymbolIgnoreCase(user.getId(), stock.getSymbol())
                .orElseGet(() -> {
                    WatchlistEntity w = new WatchlistEntity();
                    w.setUser(user);
                    w.setStock(stock);
                    WatchlistEntity saved = watchlistRepository.save(w);
                    auditLogService.record(principal.firebaseUid(), "WATCHLIST_ADDED", "watchlists/" + stock.getSymbol(), user.getCountry(), AuditOutcome.SUCCESS);
                    return saved;
                });

        StockQuoteDto quote = stockCatalogService.toQuoteDto(stock);
        return new WatchlistItemDto(
                quote.symbol(),
                quote.companyName(),
                quote.market(),
                quote.exchange(),
                quote.currency(),
                quote.price(),
                quote.dailyChangePct(),
                quote.isDemo(),
                entity.getCreatedAt()
        );
    }

    @Transactional
    public void removeSymbol(VeyloraPrincipal principal, String symbol) {
        WatchlistEntity existing = watchlistRepository
                .findByUserIdAndStockSymbolIgnoreCase(principal.userId(), symbol.trim())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "WATCHLIST_ITEM_NOT_FOUND", "Symbol not found in your watchlist."));
        watchlistRepository.delete(existing);
        auditLogService.record(principal.firebaseUid(), "WATCHLIST_REMOVED", "watchlists/" + symbol.toUpperCase(), null, AuditOutcome.SUCCESS);
    }
}
