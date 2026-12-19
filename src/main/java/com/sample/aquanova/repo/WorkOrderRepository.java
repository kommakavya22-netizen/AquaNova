package com.sample.aquanova.repo;

import java.util.List;
import java.util.Collection;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.sample.aquanova.models.User;
import com.sample.aquanova.models.WaterIssue;
import com.sample.aquanova.models.WorkOrder;

@Repository
public interface WorkOrderRepository
        extends JpaRepository<WorkOrder, Long> {

    List<WorkOrder> findByTechnician(User technician);

    List<WorkOrder> findByStatus(String status);

    List<WorkOrder> findByTechnicianAndStatus(
            User technician, String status);

    List<WorkOrder> findByIssue(WaterIssue issue);

    List<WorkOrder> findByIssueIn(List<WaterIssue> issues);

    boolean existsByIssue(WaterIssue issue);

    boolean existsByIssueAndStatusIn(
            WaterIssue issue, Collection<String> statuses);

    Optional<WorkOrder> findFirstByIssueOrderByAttemptNumberDesc(
            WaterIssue issue);

    List<WorkOrder> findByIssueAndStatusIn(
            WaterIssue issue, Collection<String> statuses);
}