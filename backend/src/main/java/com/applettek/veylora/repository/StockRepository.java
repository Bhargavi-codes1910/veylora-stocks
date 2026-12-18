package com.applettek.veylora.repository;

import com.applettek.veylora.domain.entity.StockEntity;
import com.applettek.veylora.domain.enums.CountryCode;
import com.applettek.veylora.domain.enums.ExchangeCode;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface StockRepository extends JpaRepository<StockEntity, Long> {

    Optional<StockEntity> findBySymbolIgnoreCase(String symbol);

    @Query("""
            SELECT s FROM StockEntity s
            WHERE (:market IS NULL OR s.market = :market)
              AND (:exchange IS NULL OR s.exchange = :exchange)
              AND (
                :query IS NULL
                OR LOWER(s.symbol) LIKE LOWER(CONCAT('%', :query, '%'))
                OR LOWER(s.companyName) LIKE LOWER(CONCAT('%', :query, '%'))
              )
            ORDER BY s.market ASC, s.symbol ASC
            """)
    List<StockEntity> searchCatalog(
            @Param("market") CountryCode market,
            @Param("exchange") ExchangeCode exchange,
            @Param("query") String query
    );
}
