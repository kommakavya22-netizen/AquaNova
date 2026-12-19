package com.sample.aquanova.services;

import java.util.Comparator;
import java.util.HashMap;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sample.aquanova.dto.ActiveIncidentMapDTO;
import com.sample.aquanova.models.IssueEvent;
import com.sample.aquanova.models.WaterIssue;
import com.sample.aquanova.models.User;
import com.sample.aquanova.models.WorkOrder;
import com.sample.aquanova.repo.IssueRepository;
import com.sample.aquanova.repo.IssueEventRepository;
import com.sample.aquanova.repo.UserRepository;
import com.sample.aquanova.repo.WorkOrderRepository;
import com.sample.aquanova.dto.IssueRequest;
import com.sample.aquanova.exceptions.ResourceNotFoundException;

import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class IssueService {

    private static final Set<String> ACTIVE_WORK_ORDER_STATUSES = Set.of(
            "ASSIGNED", "IN_PROGRESS", "PENDING_VERIFICATION");

    private final IssueRepository issueRepository;
    private final UserRepository userRepository;
    private final WorkOrderRepository workOrderRepository;
    private final PriorityService priorityService;
    private final IssueEventRepository eventRepository;
    private final DuplicateDetectionService duplicateDetectionService;

    public IssueService(
            IssueRepository issueRepository,
            UserRepository userRepository,
            WorkOrderRepository workOrderRepository,
            PriorityService priorityService,
            IssueEventRepository eventRepository,
            DuplicateDetectionService duplicateDetectionService) {

        this.issueRepository = issueRepository;
        this.userRepository = userRepository;
        this.workOrderRepository = workOrderRepository;
        this.priorityService = priorityService;
        this.eventRepository = eventRepository;
        this.duplicateDetectionService = duplicateDetectionService;
    }

    @Transactional
    public WaterIssue createIssue(
            IssueRequest request, Long reporterId) {

        User reporter = userRepository.findById(reporterId)
                .orElseThrow(() ->
                    new ResourceNotFoundException(
                        "Reporter not found"
                    )
                );

        WaterIssue issue = new WaterIssue();

        issue.setTitle(request.getTitle());
        issue.setDescription(request.getDescription());
        issue.setCategory(request.getCategory());
        issue.setLatitude(request.getLatitude());
        issue.setLongitude(request.getLongitude());
        issue.setAddress(request.getAddress());
        issue.setLandmark(request.getLandmark());
        issue.setReporter(reporter);

        priorityService.calculatePriority(
                issue, 0, issue.getReportedAt());

        WaterIssue saved = issueRepository.save(issue);
        IssueEvent event = new IssueEvent();
        event.setIssue(saved);
        event.setPerformedBy(reporter);
        event.setEventType("REPORT_CREATED");
        event.setNewStatus(saved.getStatus());
        event.setDescription("Citizen report created.");
        eventRepository.save(event);
        duplicateDetectionService.findPossibleDuplicates(saved);
        return saved;
    }

    public List<WaterIssue> getAllIssues() {
        return issueRepository.findAllByOrderByReportedAtDesc();
    }

    @Transactional(readOnly = true)
    public List<ActiveIncidentMapDTO> getMapIncidents(
            boolean includeClosed) {

        List<WaterIssue> incidents = issueRepository
                .findByCanonicalIssueIsNull()
                .stream()
                .filter(issue -> !"DUPLICATE".equals(issue.getStatus()))
                .filter(issue -> includeClosed
                        || !"CLOSED".equals(issue.getStatus()))
                .sorted(Comparator
                        .comparing(WaterIssue::getPriorityScore,
                                Comparator.nullsLast(
                                        Comparator.reverseOrder()))
                        .thenComparing(WaterIssue::getReportedAt,
                                Comparator.nullsLast(
                                        Comparator.naturalOrder())))
                .toList();

        Map<Long, WorkOrder> workOrders = new HashMap<>();
        List<WorkOrder> incidentOrders =
                workOrderRepository.findByIssueIn(incidents);
        incidentOrders.stream()
                .sorted(Comparator
                        .comparing((WorkOrder order) ->
                                ACTIVE_WORK_ORDER_STATUSES.contains(
                                        order.getStatus()))
                        .reversed()
                        .thenComparing(
                                WorkOrder::getAssignedAt,
                                Comparator.nullsLast(
                                        Comparator.reverseOrder())))
                .forEach(workOrder -> {
            workOrders.putIfAbsent(
                    workOrder.getIssue().getId(), workOrder);
                });

        return incidents.stream()
                .map(issue -> toMapDTO(
                        issue, workOrders.get(issue.getId())))
                .toList();
    }

    public WaterIssue getIssueById(Long id) {

        return issueRepository.findById(id)
                .orElseThrow(() ->
                    new ResourceNotFoundException(
                        "Issue not found with ID: " + id
                    )
                );
    }

    public List<WaterIssue> getIssuesByReporter(Long reporterId) {

        User reporter = userRepository.findById(reporterId)
                .orElseThrow(() ->
                    new ResourceNotFoundException(
                        "Reporter not found"
                    )
                );

        return issueRepository.findByReporter(reporter);
    }

    public List<WaterIssue> getIssuesByPriority(String priority) {
        return issueRepository.findByPriorityLevel(priority);
    }

    private ActiveIncidentMapDTO toMapDTO(
            WaterIssue issue, WorkOrder workOrder) {

        String technicianName = workOrder == null
                || workOrder.getTechnician() == null
                        ? null : workOrder.getTechnician().getName();

        return new ActiveIncidentMapDTO(
                issue.getId(),
                issue.getTitle(),
                issue.getCategory(),
                issue.getDescription(),
                issue.getAddress(),
                issue.getLandmark(),
                issue.getLatitude(),
                issue.getLongitude(),
                issue.getPriorityLevel(),
                issue.getPriorityScore(),
                issue.getPriorityReason(),
                issue.getInferredSeverity(),
                issue.getCategoryScore(),
                issue.getDescriptionSeverityScore(),
                issue.getLocationSensitivity(),
                issue.getLocationSensitivityScore(),
                issue.getLocationSensitivityEstimated(),
                issue.getTimeElapsedScore(),
                issue.getConfirmedDuplicateScore(),
                issue.getConfirmedDuplicateCount(),
                issue.getStatus(),
                issue.getReportedAt(),
                technicianName);
    }
}