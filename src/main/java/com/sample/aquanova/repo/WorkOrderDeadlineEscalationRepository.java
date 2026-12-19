package com.sample.aquanova.repo;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sample.aquanova.models.WorkOrder;
import com.sample.aquanova.models.WorkOrderDeadlineEscalation;

public interface WorkOrderDeadlineEscalationRepository
        extends JpaRepository<WorkOrderDeadlineEscalation, Long> {
    Optional<WorkOrderDeadlineEscalation> findByWorkOrderAndEscalationTypeAndStatus(
            WorkOrder workOrder, String escalationType, String status);
    List<WorkOrderDeadlineEscalation> findByStatusOrderByCreatedAtDesc(
            String status);
}
