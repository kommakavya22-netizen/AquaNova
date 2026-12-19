package com.sample.aquanova.services;

import java.util.Comparator;
import java.util.List;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sample.aquanova.models.WaterIssue;
import com.sample.aquanova.repo.IssueRepository;

@Service
public class PriorityRankingService {

    private final IssueRepository issueRepository;
    private final PriorityService priorityService;

    public PriorityRankingService(
            IssueRepository issueRepository,
            PriorityService priorityService) {

        this.issueRepository = issueRepository;
        this.priorityService = priorityService;
    }

    @Transactional
    public List<WaterIssue> getRankedIncidents() {

        List<WaterIssue> incidents = issueRepository
                .findByCanonicalIssueIsNull()
                .stream()
                .filter(issue -> "OPEN".equals(issue.getStatus()))
                .toList();

        for (WaterIssue issue : incidents) {
            if (priorityService.recalculatePriority(
                    issue, linkedDuplicateCount(issue))) {
                issueRepository.save(issue);
            }
        }

        return incidents.stream()
                .sorted(
                    Comparator.comparing(
                        WaterIssue::getPriorityScore,
                        Comparator.nullsLast(
                                Comparator.reverseOrder()))
                    .thenComparing(
                        WaterIssue::getReportedAt,
                        Comparator.nullsLast(
                                Comparator.naturalOrder()))
                )
                .toList();
    }

    @Transactional
    public List<WaterIssue> getIncidentsByPriority(
            String priority) {

        if (!"HIGH".equalsIgnoreCase(priority)
                && !"MEDIUM".equalsIgnoreCase(priority)
                && !"LOW".equalsIgnoreCase(priority)) {

            throw new IllegalArgumentException(
                    "Priority must be HIGH, MEDIUM or LOW");
        }

        return getRankedIncidents()
                .stream()
                .filter(issue ->
                    priority.equalsIgnoreCase(
                        issue.getPriorityLevel()))
                .toList();
    }

    @Scheduled(
            fixedDelayString =
                    "${aquanova.priority.refresh-interval-ms:10000}",
            initialDelayString =
                    "${aquanova.priority.initial-refresh-delay-ms:1000}")
    @Transactional
    public void refreshActiveIncidents() {

        List<WaterIssue> activeIncidents = issueRepository
                .findByCanonicalIssueIsNull()
                .stream()
                .filter(issue -> !"CLOSED".equals(issue.getStatus()))
                .filter(issue -> !"DUPLICATE".equals(issue.getStatus()))
                .toList();

        for (WaterIssue issue : activeIncidents) {
            if (priorityService.recalculatePriority(
                    issue, linkedDuplicateCount(issue))) {
                issueRepository.save(issue);
            }
        }
    }

    private int linkedDuplicateCount(WaterIssue issue) {
        return Math.toIntExact(
                issueRepository.countByCanonicalIssue(issue));
    }
}
