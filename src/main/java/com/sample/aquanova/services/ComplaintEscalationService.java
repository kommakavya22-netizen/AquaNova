package com.sample.aquanova.services;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sample.aquanova.dto.ComplaintEscalationResponse;
import com.sample.aquanova.models.ComplaintEscalation;
import com.sample.aquanova.models.Feedback;
import com.sample.aquanova.models.User;
import com.sample.aquanova.models.WaterIssue;
import com.sample.aquanova.models.WorkOrder;
import com.sample.aquanova.repo.ComplaintEscalationRepository;
import com.sample.aquanova.repo.UserRepository;

@Service
public class ComplaintEscalationService {

    private final ComplaintEscalationRepository escalationRepository;
    private final UserRepository userRepository;
    private final IncidentStatusService incidentStatusService;
    private final NotificationService notificationService;

    public ComplaintEscalationService(
            ComplaintEscalationRepository escalationRepository,
            UserRepository userRepository,
            IncidentStatusService incidentStatusService,
            NotificationService notificationService) {
        this.escalationRepository = escalationRepository;
        this.userRepository = userRepository;
        this.incidentStatusService = incidentStatusService;
        this.notificationService = notificationService;
    }

    @Transactional
    public ComplaintEscalation openFromFeedback(
            Feedback feedback,
            User reporter,
            WorkOrder previousWorkOrder) {
        WaterIssue reportedIssue = feedback.getIssue();
        WaterIssue issue = reportedIssue.getCanonicalIssue() == null
                ? reportedIssue : reportedIssue.getCanonicalIssue();
        incidentStatusService.updateIncidentStatus(issue, "OPEN");
        ComplaintEscalation escalation = new ComplaintEscalation();
        escalation.setFeedback(feedback);
        escalation.setIssue(issue);
        escalation.setPreviousWorkOrder(previousWorkOrder);
        escalation.setOpenedBy(reporter);
        escalation.setReason(feedback.getComments());
        escalation.setStatus("OPEN");
        escalation.setOpenedAt(LocalDateTime.now());
        ComplaintEscalation saved = escalationRepository.save(escalation);
        for (User coordinator : userRepository.findByRole("COORDINATOR")) {
            notificationService.create(
                    coordinator,
                    "COMPLAINT_REOPENED",
                    "Complaint reopened",
                    "A citizen reported that complaint #" + issue.getId()
                            + " is still unresolved.",
                    issue,
                    previousWorkOrder,
                    "REOPENED:" + saved.getId() + ":COORD:"
                            + coordinator.getId());
        }
        notificationService.create(
                reporter,
                "COMPLAINT_REOPENED",
                "Problem reported again",
                "Complaint #" + issue.getId()
                        + " has been reopened for further repair.",
                issue,
                previousWorkOrder,
                "REOPENED:" + saved.getId() + ":CITIZEN");
        return saved;
    }

    @Transactional
    public void recordReassignment(WorkOrder newWorkOrder) {
        Optional<ComplaintEscalation> open =
                escalationRepository
                        .findFirstByIssueAndStatusOrderByOpenedAtDesc(
                                newWorkOrder.getIssue(), "OPEN");
        if (open.isEmpty()) {
            return;
        }
        ComplaintEscalation escalation = open.get();
        escalation.setReassignmentWorkOrder(newWorkOrder);
        escalation.setReassignedAt(LocalDateTime.now());
        escalation.setStatus("REASSIGNED");
        escalationRepository.save(escalation);
    }

    @Transactional
    public void resolveForIssue(WaterIssue issue) {
        List<ComplaintEscalation> open =
                escalationRepository
                        .findByIssue_IdAndStatusOrderByOpenedAtDesc(
                                issue.getId(), "REASSIGNED");
        LocalDateTime now = LocalDateTime.now();
        for (ComplaintEscalation escalation : open) {
            escalation.setStatus("RESOLVED");
            escalation.setResolvedAt(now);
        }
        escalationRepository.saveAll(open);
    }

    @Transactional(readOnly = true)
    public List<ComplaintEscalationResponse> getMine(Long userId) {
        return escalationRepository
                .findByOpenedBy_IdOrderByOpenedAtDesc(userId)
                .stream()
                .map(ComplaintEscalationResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ComplaintEscalationResponse> getOpen() {
        return escalationRepository
                .findByStatusOrderByOpenedAtDesc("OPEN")
                .stream()
                .map(ComplaintEscalationResponse::from)
                .toList();
    }
}
