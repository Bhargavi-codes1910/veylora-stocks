package com.applettek.veylora.repository;

import com.applettek.veylora.domain.entity.PriceAlertEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PriceAlertRepository extends JpaRepository<PriceAlertEntity, Long> {
    List<PriceAlertEntity> findByUserIdOrderByCreatedAtDesc(Long userId);
    Optional<PriceAlertEntity> findByIdAndUserId(Long id, Long userId);
}
