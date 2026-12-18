package com.applettek.veylora.controller;

import com.applettek.veylora.domain.enums.CountryCode;
import com.applettek.veylora.domain.enums.ExchangeCode;
import com.applettek.veylora.dto.VeyloraDtos.StockQuoteDto;
import com.applettek.veylora.service.StockCatalogService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/stocks")
@Validated
@Tag(name = "Stock Explorer & Quotes")
public class StockController {

    private final StockCatalogService stockCatalogService;

    public StockController(StockCatalogService stockCatalogService) {
        this.stockCatalogService = stockCatalogService;
    }

    @GetMapping
    @Operation(summary = "Search equities across India (NSE/BSE) and USA (NASDAQ/NYSE)")
    public List<StockQuoteDto> listStocks(
            @RequestParam(required = false) CountryCode market,
            @RequestParam(required = false) ExchangeCode exchange,
            @RequestParam(required = false) @Size(max = 60) String q
    ) {
        return stockCatalogService.searchStocks(market, exchange, q);
    }

    @GetMapping("/{symbol}")
    @Operation(summary = "Get equity details and latest available quote (demo-labelled unless live provider enabled)")
    public StockQuoteDto getStock(
            @PathVariable @Size(min = 1, max = 20) @Pattern(regexp = "^[A-Za-z0-9._\\-]+$") String symbol
    ) {
        return stockCatalogService.getStockDetails(symbol);
    }
}
