package com.applettek.veylora.service;

import com.applettek.veylora.domain.entity.SecurityAuditLogEntity;
import com.applettek.veylora.domain.enums.AuditOutcome;
import com.applettek.veylora.domain.enums.CountryCode;
import com.applettek.veylora.dto.VeyloraDtos.AuditLogDto;
import com.applettek.veylora.repository.SecurityAuditLogRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class AuditLogService {

    private final SecurityAuditLogRepository auditLogRepository;

    public AuditLogService(SecurityAuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    @Transactional
    public void record(String actorUid, String action, String resource, CountryCode country, AuditOutcome outcome) {
        SecurityAuditLogEntity entry = new SecurityAuditLogEntity();
        entry.setActorUid(actorUid);
        entry.setAction(action);
        entry.setResource(resource);
        entry.setCountry(country != null ? country : CountryCode.US);
        entry.setOutcome(outcome);
        auditLogRepository.save(entry);
    }

    @Transactional(readOnly = true)
    public List<AuditLogDto> findForActor(String actorUid, int limit) {
        return auditLogRepository
                .findByActorUidOrderByCreatedAtDesc(actorUid, PageRequest.of(0, Math.min(limit, 100)))
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AuditLogDto> findRecentAll(int limit) {
        return auditLogRepository
                .findAllByOrderByCreatedAtDesc(PageRequest.of(0, Math.min(limit, 100)))
                .stream()
                .map(this::toDto)
                .toList();
    }

    private AuditLogDto toDto(SecurityAuditLogEntity e) {
        return new AuditLogDto(
                e.getId(),
                e.getActorUid(),
                e.getAction(),
                e.getResource(),
                e.getCountry(),
                e.getOutcome(),
                e.getCreatedAt()
        );
    }
}
