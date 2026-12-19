package com.aquanova.repository;

import com.aquanova.entity.WaterIssue;
import com.aquanova.enums.IssueCategory;
import com.aquanova.enums.IssueStatus;
import com.aquanova.enums.PriorityLevel;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;

public interface WaterIssueRepository extends JpaRepository<WaterIssue, String> {

    List<WaterIssue> findByReporterIdOrderBySubmittedAtDesc(String reporterId);

    List<WaterIssue> findAllByOrderBySubmittedAtDesc();

    List<WaterIssue> findByCanonicalReportId(String canonicalReportId);

    @Query("""
            SELECT w FROM WaterIssue w
            WHERE (:category IS NULL OR w.category = :category)
              AND (:priority IS NULL OR w.finalPriority = :priority)
              AND (:status IS NULL OR w.status = :status)
              AND (:area IS NULL OR w.area = :area)
              AND (:technicianId IS NULL OR w.assignedTechnicianId = :technicianId)
              AND (:fromInstant IS NULL OR w.submittedAt >= :fromInstant)
              AND (:toInstant IS NULL OR w.submittedAt <= :toInstant)
              AND (:search IS NULL
                   OR LOWER(w.id) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(w.reporterName) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(w.address) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(w.description) LIKE LOWER(CONCAT('%', :search, '%')))
            ORDER BY w.submittedAt DESC
            """)
    List<WaterIssue> searchReports(
            @Param("category") IssueCategory category,
            @Param("priority") PriorityLevel priority,
            @Param("status") IssueStatus status,
            @Param("area") String area,
            @Param("technicianId") String technicianId,
            @Param("fromInstant") Instant fromInstant,
            @Param("toInstant") Instant toInstant,
            @Param("search") String search
    );
}
