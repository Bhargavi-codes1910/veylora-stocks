package com.applettek.veylora.repository;

import com.applettek.veylora.domain.entity.StockQuoteEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface StockQuoteRepository extends JpaRepository<StockQuoteEntity, Long> {
    Optional<StockQuoteEntity> findTopByStockIdOrderByQuotedAtDesc(Long stockId);
}
