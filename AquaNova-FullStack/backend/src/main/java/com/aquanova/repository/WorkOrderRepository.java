package com.aquanova.repository;

import com.aquanova.entity.WorkOrder;
import com.aquanova.enums.WorkOrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface WorkOrderRepository extends JpaRepository<WorkOrder, String> {
    List<WorkOrder> findByTechnicianIdOrderByAssignedAtDesc(String technicianId);
    List<WorkOrder> findAllByOrderByAssignedAtDesc();
    Optional<WorkOrder> findFirstByReportIdAndStatusNot(String reportId, WorkOrderStatus status);
    Optional<WorkOrder> findFirstByReportIdOrderByAssignedAtDesc(String reportId);
    long countByTechnicianIdAndStatusNot(String technicianId, WorkOrderStatus status);
    long countByTechnicianIdAndStatus(String technicianId, WorkOrderStatus status);
    long countByTechnicianId(String technicianId);
}
