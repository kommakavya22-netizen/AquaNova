package com.aquanova.repository;

import com.aquanova.entity.RepairEvidence;
import com.aquanova.enums.EvidenceType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RepairEvidenceRepository extends JpaRepository<RepairEvidence, String> {
    List<RepairEvidence> findByWorkOrderIdOrderByUploadedAtAsc(String workOrderId);
    List<RepairEvidence> findByIssueIdOrderByUploadedAtAsc(String issueId);
    long countByWorkOrderIdAndEvidenceType(String workOrderId, EvidenceType evidenceType);
}
