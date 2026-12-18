package com.applettek.veylora.controller;

import com.applettek.veylora.dto.VeyloraDtos.WatchlistItemDto;
import com.applettek.veylora.security.VeyloraPrincipal;
import com.applettek.veylora.service.WatchlistService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/watchlist")
@Validated
@Tag(name = "User Watchlist")
public class WatchlistController {

    private final WatchlistService watchlistService;

    public WatchlistController(WatchlistService watchlistService) {
        this.watchlistService = watchlistService;
    }

    @GetMapping
    @Operation(summary = "List stocks saved in the authenticated user's watchlist")
    public List<WatchlistItemDto> listWatchlist(@AuthenticationPrincipal VeyloraPrincipal principal) {
        return watchlistService.getUserWatchlist(principal);
    }

    @PostMapping("/{symbol}")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Add a stock symbol to the authenticated user's watchlist")
    public WatchlistItemDto addSymbol(
            @AuthenticationPrincipal VeyloraPrincipal principal,
            @PathVariable @Size(min = 1, max = 20) @Pattern(regexp = "^[A-Za-z0-9._\\-]+$") String symbol
    ) {
        return watchlistService.addSymbol(principal, symbol);
    }

    @DeleteMapping("/{symbol}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Remove a stock symbol from the authenticated user's watchlist")
    public void removeSymbol(
            @AuthenticationPrincipal VeyloraPrincipal principal,
            @PathVariable @Size(min = 1, max = 20) @Pattern(regexp = "^[A-Za-z0-9._\\-]+$") String symbol
    ) {
        watchlistService.removeSymbol(principal, symbol);
    }
}
