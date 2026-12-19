package com.sample.aquanova.repo;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sample.aquanova.models.ComplaintEscalation;
import com.sample.aquanova.models.WaterIssue;

public interface ComplaintEscalationRepository
        extends JpaRepository<ComplaintEscalation, Long> {

    List<ComplaintEscalation> findByOpenedBy_IdOrderByOpenedAtDesc(
            Long userId);

    List<ComplaintEscalation> findByStatusOrderByOpenedAtDesc(
            String status);

    Optional<ComplaintEscalation>
            findFirstByIssueAndStatusOrderByOpenedAtDesc(
                    WaterIssue issue, String status);

    List<ComplaintEscalation>
            findByIssue_IdAndStatusOrderByOpenedAtDesc(
                    Long issueId, String status);
}
