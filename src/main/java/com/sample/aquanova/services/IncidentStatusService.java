package com.sample.aquanova.services;

import java.util.List;
import java.util.ArrayList;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sample.aquanova.models.IssueEvent;
import com.sample.aquanova.models.WaterIssue;
import com.sample.aquanova.repo.IssueEventRepository;
import com.sample.aquanova.repo.IssueRepository;
import com.sample.aquanova.security.CurrentUserService;

@Service
public class IncidentStatusService {

    private final IssueRepository issueRepository;
    private final IssueEventRepository eventRepository;
    private final CurrentUserService currentUserService;

    public IncidentStatusService(
            IssueRepository issueRepository,
            IssueEventRepository eventRepository,
            CurrentUserService currentUserService) {

        this.issueRepository = issueRepository;
        this.eventRepository = eventRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional
    public void updateIncidentStatus(
            WaterIssue mainIssue, String status) {

        if (mainIssue.getCanonicalIssue() != null) {
            throw new IllegalArgumentException(
                    "Status must be updated through the main incident");
        }

        List<IssueEvent> events = new ArrayList<>();
        recordStatusChange(mainIssue, status, events);

        issueRepository.save(mainIssue);

        List<WaterIssue> linkedReports =
                issueRepository.findByCanonicalIssue(mainIssue);

        for (WaterIssue report : linkedReports) {
            recordStatusChange(report, status, events);
        }

        issueRepository.saveAll(linkedReports);
        eventRepository.saveAll(events);
    }

    private void recordStatusChange(
            WaterIssue issue,
            String nextStatus,
            List<IssueEvent> events) {
        String previousStatus = issue.getStatus();
        if (nextStatus.equals(previousStatus)) {
            return;
        }

        issue.setStatus(nextStatus);
        IssueEvent event = new IssueEvent();
        event.setIssue(issue);
        event.setPerformedBy(currentUserService.getCurrentUser());
        event.setEventType("STATUS_CHANGED");
        event.setPreviousStatus(previousStatus);
        event.setNewStatus(nextStatus);
        event.setDescription(
                "Incident status changed from " + previousStatus
                        + " to " + nextStatus + ".");
        events.add(event);
    }
}