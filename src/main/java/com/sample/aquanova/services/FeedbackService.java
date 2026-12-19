package com.sample.aquanova.services;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sample.aquanova.dto.FeedbackRequest;
import com.sample.aquanova.exceptions.ResourceNotFoundException;
import com.sample.aquanova.models.Feedback;
import com.sample.aquanova.models.IssueEvent;
import com.sample.aquanova.models.User;
import com.sample.aquanova.models.WaterIssue;
import com.sample.aquanova.models.WorkOrder;
import com.sample.aquanova.repo.FeedbackRepository;
import com.sample.aquanova.repo.IssueEventRepository;
import com.sample.aquanova.repo.IssueRepository;
import com.sample.aquanova.repo.WorkOrderRepository;
import com.sample.aquanova.security.CurrentUserService;

@Service
public class FeedbackService {

    private final FeedbackRepository feedbackRepository;
    private final IssueRepository issueRepository;
    private final CurrentUserService currentUserService;
    private final IssueEventRepository eventRepository;
    private final WorkOrderRepository workOrderRepository;
    private final ComplaintEscalationService escalationService;

    public FeedbackService(
            FeedbackRepository feedbackRepository,
            IssueRepository issueRepository,
            CurrentUserService currentUserService,
            IssueEventRepository eventRepository,
            WorkOrderRepository workOrderRepository,
            ComplaintEscalationService escalationService) {

        this.feedbackRepository = feedbackRepository;
        this.issueRepository = issueRepository;
        this.currentUserService = currentUserService;
        this.eventRepository = eventRepository;
        this.workOrderRepository = workOrderRepository;
        this.escalationService = escalationService;
    }

    @Transactional
    public Feedback submitFeedback(
            Long issueId, FeedbackRequest request) {

        currentUserService.requireRole("REPORTER");
        if (Boolean.FALSE.equals(request.getIssueResolved())
                && (request.getComments() == null
                    || request.getComments().trim().length() < 10)) {
            throw new IllegalArgumentException(
                    "Please explain in at least 10 characters why the problem still exists");
        }

        User user = currentUserService.getCurrentUser();

        WaterIssue issue = issueRepository
                .findByIdForUpdate(issueId)
                .orElseThrow(() ->
                    new ResourceNotFoundException(
                            "Issue not found"));

        currentUserService.requireOwnership(
                issue.getReporter().getId());

        if (!"CLOSED".equals(issue.getStatus())) {

            throw new IllegalStateException(
                    "Feedback is available after repair verification");
        }

        WaterIssue canonicalIssue = issue.getCanonicalIssue() == null
                ? issue : issue.getCanonicalIssue();
        WorkOrder previousWorkOrder = workOrderRepository
                .findFirstByIssueOrderByAttemptNumberDesc(canonicalIssue)
                .orElse(null);
        boolean alreadyResponded = previousWorkOrder == null
                ? feedbackRepository.existsByIssueAndUser(issue, user)
                : feedbackRepository.existsByWorkOrderAndUser(
                        previousWorkOrder, user);
        if (alreadyResponded) {

            throw new IllegalStateException(
                    "Feedback has already been submitted");
        }

        Feedback feedback = new Feedback();

        feedback.setIssue(issue);
        feedback.setUser(user);
        feedback.setWorkOrder(previousWorkOrder);
        feedback.setRating(request.getRating());
        feedback.setComments(request.getComments());
        feedback.setIssueResolved(
                request.getIssueResolved());
        feedback.setSubmittedAt(LocalDateTime.now());

        Feedback saved = feedbackRepository.save(feedback);
        IssueEvent event = new IssueEvent();
        event.setIssue(issue);
        event.setPerformedBy(user);
        event.setEventType("CITIZEN_FEEDBACK_SUBMITTED");
        event.setDescription(
                "Citizen feedback submitted after verified repair "
                        + "(rating: " + request.getRating() + "/5).");
        eventRepository.save(event);
        if (Boolean.FALSE.equals(request.getIssueResolved())) {
            escalationService.openFromFeedback(
                    saved, user, previousWorkOrder);
        }
        return saved;
    }

    public List<Feedback> getMyFeedback() {

        currentUserService.requireRole("REPORTER");

        return feedbackRepository.findByUser(
                currentUserService.getCurrentUser());
    }

    public List<Feedback> getAllFeedback() {

        currentUserService.requireRole("COORDINATOR");

        return feedbackRepository.findAll();
    }
}