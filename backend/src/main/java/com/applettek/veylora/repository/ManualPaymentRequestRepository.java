package com.applettek.veylora.repository;

import com.applettek.veylora.domain.entity.ManualPaymentRequestEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ManualPaymentRequestRepository extends JpaRepository<ManualPaymentRequestEntity, Long> {
    List<ManualPaymentRequestEntity> findByUserIdOrderByCreatedAtDesc(Long userId);
    List<ManualPaymentRequestEntity> findAllByOrderByCreatedAtDesc();
}
