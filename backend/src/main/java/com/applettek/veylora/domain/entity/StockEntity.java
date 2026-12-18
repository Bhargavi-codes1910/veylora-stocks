package com.applettek.veylora.domain.entity;

import com.applettek.veylora.domain.enums.CountryCode;
import com.applettek.veylora.domain.enums.CurrencyCode;
import com.applettek.veylora.domain.enums.ExchangeCode;
import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "stocks")
public class StockEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "symbol", nullable = false, length = 20)
    private String symbol;

    @Column(name = "company_name", nullable = false, length = 140)
    private String companyName;

    @Enumerated(EnumType.STRING)
    @Column(name = "market", nullable = false, length = 2)
    private CountryCode market;

    @Enumerated(EnumType.STRING)
    @Column(name = "exchange", nullable = false, length = 16)
    private ExchangeCode exchange;

    @Enumerated(EnumType.STRING)
    @Column(name = "secondary_exchange", length = 16)
    private ExchangeCode secondaryExchange;

    @Enumerated(EnumType.STRING)
    @Column(name = "currency", nullable = false, length = 3)
    private CurrencyCode currency;

    @Column(name = "sector", nullable = false, length = 120)
    private String sector;

    @Column(name = "headquarters", nullable = false, length = 140)
    private String headquarters;

    @Column(name = "market_cap_label", nullable = false, length = 120)
    private String marketCapLabel;

    @Column(name = "summary", nullable = false, columnDefinition = "TEXT")
    private String summary;

    @Column(name = "is_demo_only", nullable = false)
    private boolean demoOnly = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        this.createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public String getSymbol() { return symbol; }
    public void setSymbol(String symbol) { this.symbol = symbol; }
    public String getCompanyName() { return companyName; }
    public void setCompanyName(String companyName) { this.companyName = companyName; }
    public CountryCode getMarket() { return market; }
    public void setMarket(CountryCode market) { this.market = market; }
    public ExchangeCode getExchange() { return exchange; }
    public void setExchange(ExchangeCode exchange) { this.exchange = exchange; }
    public ExchangeCode getSecondaryExchange() { return secondaryExchange; }
    public void setSecondaryExchange(ExchangeCode secondaryExchange) { this.secondaryExchange = secondaryExchange; }
    public CurrencyCode getCurrency() { return currency; }
    public void setCurrency(CurrencyCode currency) { this.currency = currency; }
    public String getSector() { return sector; }
    public void setSector(String sector) { this.sector = sector; }
    public String getHeadquarters() { return headquarters; }
    public void setHeadquarters(String headquarters) { this.headquarters = headquarters; }
    public String getMarketCapLabel() { return marketCapLabel; }
    public void setMarketCapLabel(String marketCapLabel) { this.marketCapLabel = marketCapLabel; }
    public String getSummary() { return summary; }
    public void setSummary(String summary) { this.summary = summary; }
    public boolean isDemoOnly() { return demoOnly; }
    public void setDemoOnly(boolean demoOnly) { this.demoOnly = demoOnly; }
    public Instant getCreatedAt() { return createdAt; }
}
