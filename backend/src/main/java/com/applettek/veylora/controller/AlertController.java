package com.applettek.veylora.controller;

import com.applettek.veylora.dto.VeyloraDtos.CreateAlertRequest;
import com.applettek.veylora.dto.VeyloraDtos.PriceAlertDto;
import com.applettek.veylora.dto.VeyloraDtos.UpdateAlertRequest;
import com.applettek.veylora.security.VeyloraPrincipal;
import com.applettek.veylora.service.PriceAlertService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/alerts")
@Tag(name = "Price Alerts")
public class AlertController {

    private final PriceAlertService alertService;

    public AlertController(PriceAlertService alertService) {
        this.alertService = alertService;
    }

    @GetMapping
    @Operation(summary = "List price alerts belonging to the authenticated user")
    public List<PriceAlertDto> listAlerts(@AuthenticationPrincipal VeyloraPrincipal principal) {
        return alertService.listOwnedAlerts(principal);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Create a new price alert rule")
    public PriceAlertDto createAlert(
            @AuthenticationPrincipal VeyloraPrincipal principal,
            @Valid @RequestBody CreateAlertRequest req
    ) {
        return alertService.createAlert(principal, req);
    }

    @PatchMapping("/{alertId}")
    @Operation(summary = "Update or toggle an alert owned by the authenticated user")
    public PriceAlertDto updateAlert(
            @AuthenticationPrincipal VeyloraPrincipal principal,
            @PathVariable Long alertId,
            @Valid @RequestBody UpdateAlertRequest req
    ) {
        return alertService.updateOwnedAlert(principal, alertId, req);
    }

    @DeleteMapping("/{alertId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Delete an alert owned by the authenticated user")
    public void deleteAlert(
            @AuthenticationPrincipal VeyloraPrincipal principal,
            @PathVariable Long alertId
    ) {
        alertService.deleteOwnedAlert(principal, alertId);
    }
}
