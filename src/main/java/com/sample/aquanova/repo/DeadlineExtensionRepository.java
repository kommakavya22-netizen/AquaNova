package com.sample.aquanova.repo;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sample.aquanova.models.DeadlineExtension;
import com.sample.aquanova.models.WorkOrder;

public interface DeadlineExtensionRepository
        extends JpaRepository<DeadlineExtension, Long> {
    List<DeadlineExtension> findByWorkOrderOrderByCreatedAtDesc(
            WorkOrder workOrder);
}
