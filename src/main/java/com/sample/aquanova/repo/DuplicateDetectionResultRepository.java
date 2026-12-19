package com.sample.aquanova.repo;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.sample.aquanova.models.DuplicateDetectionResult;
import com.sample.aquanova.models.WaterIssue;

@Repository
public interface DuplicateDetectionResultRepository
        extends JpaRepository<DuplicateDetectionResult, Long> {

    Optional<DuplicateDetectionResult> findBySourceIssueAndCandidateIssue(
            WaterIssue sourceIssue, WaterIssue candidateIssue);

    List<DuplicateDetectionResult>
            findBySourceIssue_IdOrderByCombinedScoreDesc(Long sourceIssueId);

    List<DuplicateDetectionResult>
            findBySourceIssueOrCandidateIssue(
                    WaterIssue sourceIssue, WaterIssue candidateIssue);
}
