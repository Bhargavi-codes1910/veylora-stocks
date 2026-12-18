package com.applettek.veylora.repository;

import com.applettek.veylora.domain.entity.SecurityAuditLogEntity;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SecurityAuditLogRepository extends JpaRepository<SecurityAuditLogEntity, Long> {
    List<SecurityAuditLogEntity> findByActorUidOrderByCreatedAtDesc(String actorUid, Pageable pageable);
    List<SecurityAuditLogEntity> findAllByOrderByCreatedAtDesc(Pageable pageable);
}
