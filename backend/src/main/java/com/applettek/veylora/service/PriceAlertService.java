package com.applettek.veylora.service;

import com.applettek.veylora.domain.entity.PriceAlertEntity;
import com.applettek.veylora.domain.entity.StockEntity;
import com.applettek.veylora.domain.entity.UserEntity;
import com.applettek.veylora.domain.enums.AuditOutcome;
import com.applettek.veylora.dto.VeyloraDtos.CreateAlertRequest;
import com.applettek.veylora.dto.VeyloraDtos.PriceAlertDto;
import com.applettek.veylora.dto.VeyloraDtos.UpdateAlertRequest;
import com.applettek.veylora.exception.ApiException;
import com.applettek.veylora.repository.PriceAlertRepository;
import com.applettek.veylora.security.VeyloraPrincipal;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class PriceAlertService {

    private final PriceAlertRepository alertRepository;
    private final UserSyncService userSyncService;
    private final StockCatalogService stockCatalogService;
    private final AuditLogService auditLogService;

    public PriceAlertService(
            PriceAlertRepository alertRepository,
            UserSyncService userSyncService,
            StockCatalogService stockCatalogService,
            AuditLogService auditLogService
    ) {
        this.alertRepository = alertRepository;
        this.userSyncService = userSyncService;
        this.stockCatalogService = stockCatalogService;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public List<PriceAlertDto> listOwnedAlerts(VeyloraPrincipal principal) {
        return alertRepository.findByUserIdOrderByCreatedAtDesc(principal.userId())
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public PriceAlertDto createAlert(VeyloraPrincipal principal, CreateAlertRequest req) {
        UserEntity user = userSyncService.getByIdOrThrow(principal.userId());
        StockEntity stock = stockCatalogService.findStockOrThrow(req.symbol());

        PriceAlertEntity alert = new PriceAlertEntity();
        alert.setUser(user);
        alert.setStock(stock);
        alert.setConditionType(req.condition());
        alert.setTargetPrice(req.targetPrice());
        alert.setCurrency(stock.getCurrency());
        alert.setActive(true);
        alert.setNote(req.note() == null ? "" : req.note().trim());

        PriceAlertEntity saved = alertRepository.save(alert);
        auditLogService.record(principal.firebaseUid(), "PRICE_ALERT_CREATED", "price_alerts/" + saved.getId(), user.getCountry(), AuditOutcome.SUCCESS);
        return toDto(saved);
    }

    @Transactional
    public PriceAlertDto updateOwnedAlert(VeyloraPrincipal principal, Long alertId, UpdateAlertRequest req) {
        PriceAlertEntity alert = alertRepository.findByIdAndUserId(alertId, principal.userId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "ALERT_NOT_FOUND", "Alert not found for your account."));

        if (req.condition() != null) {
            alert.setConditionType(req.condition());
        }
        if (req.targetPrice() != null) {
            alert.setTargetPrice(req.targetPrice());
        }
        if (req.active() != null) {
            alert.setActive(req.active());
        }
        if (req.note() != null) {
            alert.setNote(req.note().trim());
        }

        PriceAlertEntity saved = alertRepository.save(alert);
        auditLogService.record(principal.firebaseUid(), "PRICE_ALERT_UPDATED", "price_alerts/" + saved.getId(), null, AuditOutcome.SUCCESS);
        return toDto(saved);
    }

    @Transactional
    public void deleteOwnedAlert(VeyloraPrincipal principal, Long alertId) {
        PriceAlertEntity alert = alertRepository.findByIdAndUserId(alertId, principal.userId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "ALERT_NOT_FOUND", "Alert not found for your account."));
        alertRepository.delete(alert);
        auditLogService.record(principal.firebaseUid(), "PRICE_ALERT_DELETED", "price_alerts/" + alertId, null, AuditOutcome.SUCCESS);
    }

    private PriceAlertDto toDto(PriceAlertEntity e) {
        return new PriceAlertDto(
                e.getId(),
                e.getStock().getSymbol(),
                e.getStock().getCompanyName(),
                e.getConditionType(),
                e.getTargetPrice(),
                e.getCurrency(),
                e.isActive(),
                e.getNote(),
                e.getStock().isDemoOnly(),
                e.getCreatedAt(),
                e.getUpdatedAt()
        );
    }
}
