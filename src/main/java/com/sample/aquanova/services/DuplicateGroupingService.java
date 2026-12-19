package com.sample.aquanova.services;

import java.util.List;
import java.time.LocalDateTime;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sample.aquanova.dto.DuplicateGroupRequest;
import com.sample.aquanova.exceptions.ResourceNotFoundException;
import com.sample.aquanova.models.DuplicateDetectionResult;
import com.sample.aquanova.models.WaterIssue;
import com.sample.aquanova.repo.DuplicateDetectionResultRepository;
import com.sample.aquanova.repo.IssueRepository;
import com.sample.aquanova.repo.WorkOrderRepository;
import com.sample.aquanova.security.CurrentUserService;

@Service
public class DuplicateGroupingService {

    private static final Set<String> ACTIVE_WORK_ORDER_STATUSES = Set.of(
            "ASSIGNED", "IN_PROGRESS", "PENDING_VERIFICATION");

    private final IssueRepository issueRepository;
    private final WorkOrderRepository workOrderRepository;
    private final PriorityService priorityService;
    private final DuplicateDetectionResultRepository resultRepository;
    private final CurrentUserService currentUserService;

    public DuplicateGroupingService(
            IssueRepository issueRepository,
            WorkOrderRepository workOrderRepository,
            PriorityService priorityService,
            DuplicateDetectionResultRepository resultRepository,
            CurrentUserService currentUserService) {

        this.issueRepository = issueRepository;
        this.workOrderRepository = workOrderRepository;
        this.priorityService = priorityService;
        this.resultRepository = resultRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional
    public WaterIssue groupDuplicate(
            DuplicateGroupRequest request) {
        currentUserService.requireRole("COORDINATOR");

        Long canonicalId = request.getCanonicalIssueId();
        Long duplicateId = request.getDuplicateIssueId();

        if (canonicalId.equals(duplicateId)) {
            throw new IllegalArgumentException(
                    "An issue cannot be grouped with itself");
        }

        Long firstId = Math.min(canonicalId, duplicateId);
        Long secondId = Math.max(canonicalId, duplicateId);

        WaterIssue first = issueRepository
                .findByIdForUpdate(firstId)
                .orElseThrow(() ->
                    new ResourceNotFoundException(
                            "Issue not found: " + firstId));

        WaterIssue second = issueRepository
                .findByIdForUpdate(secondId)
                .orElseThrow(() ->
                    new ResourceNotFoundException(
                            "Issue not found: " + secondId));

        WaterIssue canonicalIssue =
                canonicalId.equals(firstId) ? first : second;

        WaterIssue duplicateIssue =
                duplicateId.equals(firstId) ? first : second;

        if (canonicalIssue.getCanonicalIssue() != null) {
            throw new IllegalStateException(
                    "Main issue cannot itself be a duplicate");
        }

        if (duplicateIssue.getCanonicalIssue() != null) {
            throw new IllegalStateException(
                    "This complaint is already grouped");
        }

        if (!"OPEN".equals(canonicalIssue.getStatus())
                || !"OPEN".equals(duplicateIssue.getStatus())) {

            throw new IllegalStateException(
                    "Both complaints must be OPEN before grouping");
        }

        if (workOrderRepository.existsByIssueAndStatusIn(
                    canonicalIssue, ACTIVE_WORK_ORDER_STATUSES)
                || workOrderRepository.existsByIssueAndStatusIn(
                    duplicateIssue, ACTIVE_WORK_ORDER_STATUSES)) {

            throw new IllegalStateException(
                    "Complaints with existing work orders cannot be grouped");
        }

        if (issueRepository.countByCanonicalIssue(
                duplicateIssue) > 0) {

            throw new IllegalStateException(
                    "An existing main incident cannot become a duplicate");
        }

        duplicateIssue.setCanonicalIssue(canonicalIssue);
        duplicateIssue.setStatus("DUPLICATE");
        issueRepository.save(duplicateIssue);
        acknowledgePair(canonicalIssue, duplicateIssue);
        issueRepository.flush();

        int linkedDuplicateCount = Math.toIntExact(
                issueRepository.countByCanonicalIssue(canonicalIssue));
        if (priorityService.recalculatePriority(
                canonicalIssue, linkedDuplicateCount)) {
            issueRepository.save(canonicalIssue);
        }

        return duplicateIssue;
    }

    private void acknowledgePair(
            WaterIssue canonicalIssue, WaterIssue duplicateIssue) {
        LocalDateTime acknowledgedAt = LocalDateTime.now();
        resultRepository.findBySourceIssueAndCandidateIssue(
                canonicalIssue, duplicateIssue)
                .ifPresent(result -> acknowledge(
                        result, canonicalIssue, acknowledgedAt));
        resultRepository.findBySourceIssueAndCandidateIssue(
                duplicateIssue, canonicalIssue)
                .ifPresent(result -> acknowledge(
                        result, canonicalIssue, acknowledgedAt));
    }

    private void acknowledge(
            DuplicateDetectionResult result,
            WaterIssue canonicalIssue,
            LocalDateTime acknowledgedAt) {
        result.setCanonicalIssue(canonicalIssue);
        result.setDecisionStatus("CONFIRMED_DUPLICATE");
        result.setDecisionReason(
                "Coordinator confirmed duplicate grouping.");
        result.setAcknowledgedBy(currentUserService.getCurrentUser());
        result.setAcknowledgedAt(acknowledgedAt);
        resultRepository.save(result);
    }

    public List<WaterIssue> getGroupedReports(
            Long canonicalIssueId) {

        return issueRepository.findByCanonicalIssue(
                getIssue(canonicalIssueId));
    }

    public long getTotalReportCount(Long canonicalIssueId) {

        return 1 + issueRepository.countByCanonicalIssue(
                getIssue(canonicalIssueId));
    }

    public List<WaterIssue> getMainIncidents() {

        return issueRepository
                .findByCanonicalIssueIsNullOrderByReportedAtDesc();
    }

    private WaterIssue getIssue(Long id) {

        return issueRepository.findById(id)
                .orElseThrow(() ->
                    new ResourceNotFoundException(
                            "Issue not found: " + id));
    }
}