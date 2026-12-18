package com.applettek.veylora.domain.entity;

import com.applettek.veylora.domain.enums.MarketDataSource;
import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "stock_quotes")
public class StockQuoteEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "stock_id", nullable = false)
    private StockEntity stock;

    @Column(name = "price", nullable = false, precision = 14, scale = 4)
    private BigDecimal price;

    @Column(name = "daily_change_pct", nullable = false, precision = 7, scale = 4)
    private BigDecimal dailyChangePct;

    @Enumerated(EnumType.STRING)
    @Column(name = "data_source", nullable = false, length = 32)
    private MarketDataSource dataSource = MarketDataSource.DEMO;

    @Column(name = "is_demo", nullable = false)
    private boolean demo = true;

    @Column(name = "quoted_at", nullable = false)
    private Instant quotedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        this.createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public StockEntity getStock() { return stock; }
    public void setStock(StockEntity stock) { this.stock = stock; }
    public BigDecimal getPrice() { return price; }
    public void setPrice(BigDecimal price) { this.price = price; }
    public BigDecimal getDailyChangePct() { return dailyChangePct; }
    public void setDailyChangePct(BigDecimal dailyChangePct) { this.dailyChangePct = dailyChangePct; }
    public MarketDataSource getDataSource() { return dataSource; }
    public void setDataSource(MarketDataSource dataSource) { this.dataSource = dataSource; }
    public boolean isDemo() { return demo; }
    public void setDemo(boolean demo) { this.demo = demo; }
    public Instant getQuotedAt() { return quotedAt; }
    public void setQuotedAt(Instant quotedAt) { this.quotedAt = quotedAt; }
    public Instant getCreatedAt() { return createdAt; }
}
