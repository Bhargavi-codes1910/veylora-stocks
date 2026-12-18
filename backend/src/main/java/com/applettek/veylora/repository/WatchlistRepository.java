package com.applettek.veylora.repository;

import com.applettek.veylora.domain.entity.WatchlistEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface WatchlistRepository extends JpaRepository<WatchlistEntity, Long> {
    List<WatchlistEntity> findByUserIdOrderByCreatedAtDesc(Long userId);
    Optional<WatchlistEntity> findByUserIdAndStockSymbolIgnoreCase(Long userId, String symbol);
    boolean existsByUserIdAndStockId(Long userId, Long stockId);
}
