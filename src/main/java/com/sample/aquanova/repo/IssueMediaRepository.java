package com.sample.aquanova.repo;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.sample.aquanova.models.IssueMedia;
import com.sample.aquanova.models.WaterIssue;
import com.sample.aquanova.models.WorkOrder;

@Repository
public interface IssueMediaRepository
        extends JpaRepository<IssueMedia, Long> {

    List<IssueMedia> findByIssue(WaterIssue issue);

    List<IssueMedia> findByEvidenceType(String evidenceType);

    List<IssueMedia> findByIssueAndEvidenceType(
            WaterIssue issue, String evidenceType);

    List<IssueMedia> findByWorkOrder(WorkOrder workOrder);

    boolean existsByWorkOrderAndEvidenceType(
            WorkOrder workOrder, String evidenceType);

    List<IssueMedia> findByImageHash(String imageHash);
}