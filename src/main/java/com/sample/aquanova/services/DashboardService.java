package com.sample.aquanova.services;

import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sample.aquanova.models.User;
import com.sample.aquanova.models.WaterIssue;
import com.sample.aquanova.models.WorkOrder;
import com.sample.aquanova.repo.IssueRepository;
import com.sample.aquanova.repo.UserRepository;
import com.sample.aquanova.repo.WorkOrderRepository;
import com.sample.aquanova.security.CurrentUserService;

@Service
public class DashboardService {

    private final IssueRepository issueRepository;
    private final WorkOrderRepository workOrderRepository;
    private final UserRepository userRepository;
    private final CurrentUserService currentUserService;

    public DashboardService(
            IssueRepository issueRepository,
            WorkOrderRepository workOrderRepository,
            UserRepository userRepository,
            CurrentUserService currentUserService) {

        this.issueRepository = issueRepository;
        this.workOrderRepository = workOrderRepository;
        this.userRepository = userRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getCoordinatorDashboard() {

        currentUserService.requireRole("COORDINATOR");

        List<WaterIssue> allReports =
                issueRepository.findAll();

        List<WaterIssue> mainIncidents =
                allReports.stream()
                .filter(issue ->
                    issue.getCanonicalIssue() == null)
                .toList();

        List<WaterIssue> activeIncidents =
                mainIncidents.stream()
                .filter(issue ->
                    !"CLOSED".equals(issue.getStatus()))
                .toList();

        List<WaterIssue> rankedIncidents =
                activeIncidents.stream()
                .sorted(
                    Comparator.comparing(
                        WaterIssue::getPriorityScore)
                    .reversed()
                    .thenComparing(
                        WaterIssue::getReportedAt,
                        Comparator.nullsLast(
                            Comparator.naturalOrder())))
                .toList();

        Map<String, Object> dashboard =
                new LinkedHashMap<>();

        dashboard.put("totalReports",
                allReports.size());

        dashboard.put("totalIncidents",
                mainIncidents.size());

        dashboard.put("duplicateReports",
                allReports.size() - mainIncidents.size());

        dashboard.put("activeIncidents",
                activeIncidents.size());

        dashboard.put("openIncidents",
                countStatus(mainIncidents, "OPEN"));

        dashboard.put("assignedIncidents",
                countStatus(mainIncidents, "ASSIGNED"));

        dashboard.put("inProgressIncidents",
                countStatus(mainIncidents, "IN_PROGRESS"));

        dashboard.put("pendingVerification",
                countStatus(
                    mainIncidents, "PENDING_VERIFICATION"));

        dashboard.put("closedIncidents",
                countStatus(mainIncidents, "CLOSED"));

        dashboard.put("highPriority",
                countPriority(activeIncidents, "HIGH"));

        dashboard.put("mediumPriority",
                countPriority(activeIncidents, "MEDIUM"));

        dashboard.put("lowPriority",
                countPriority(activeIncidents, "LOW"));

        dashboard.put("incidents", rankedIncidents);

        return dashboard;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getCitizenDashboard() {

        currentUserService.requireRole("REPORTER");

        User user = currentUserService.getCurrentUser();

        List<WaterIssue> reports =
                issueRepository.findByReporter(user);

        Map<String, Object> dashboard =
                new LinkedHashMap<>();

        dashboard.put("totalReports", reports.size());

        dashboard.put("openReports",
                countStatus(reports, "OPEN"));

        dashboard.put("closedReports",
                countStatus(reports, "CLOSED"));

        dashboard.put("activeReports",
                reports.stream()
                .filter(issue ->
                    !"CLOSED".equals(issue.getStatus()))
                .count());

        dashboard.put("reports", reports);

        return dashboard;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getTechnicianDashboard() {

        currentUserService.requireRole("TECHNICIAN");

        List<WorkOrder> orders =
                workOrderRepository.findByTechnician(
                    currentUserService.getCurrentUser());

        Map<String, Object> dashboard =
                new LinkedHashMap<>();

        dashboard.put("totalAssignments", orders.size());

        dashboard.put("assigned",
                countWorkStatus(orders, "ASSIGNED"));

        dashboard.put("inProgress",
                countWorkStatus(orders, "IN_PROGRESS"));

        dashboard.put("pendingVerification",
                countWorkStatus(
                    orders, "PENDING_VERIFICATION"));

        dashboard.put("verified",
                countWorkStatus(orders, "VERIFIED"));

        dashboard.put("verificationFailed",
                countWorkStatus(
                    orders, "VERIFICATION_FAILED"));

        dashboard.put("workOrders", orders);

        return dashboard;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getTechnicians() {

        currentUserService.requireRole("COORDINATOR");

        return userRepository.findAll()
                .stream()
                .filter(user ->
                    "TECHNICIAN".equals(user.getRole()))
                .map(user -> {

                    Map<String, Object> technician =
                            new LinkedHashMap<>();

                    technician.put("id", user.getId());
                    technician.put("name", user.getName());
                    technician.put("email", user.getEmail());

                    return technician;
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public List<WorkOrder> getPendingVerifications() {

        currentUserService.requireRole("COORDINATOR");

        return workOrderRepository.findByStatus(
                "PENDING_VERIFICATION");
    }

    private long countStatus(
            List<WaterIssue> issues, String status) {

        return issues.stream()
                .filter(issue ->
                    status.equals(issue.getStatus()))
                .count();
    }

    private long countPriority(
            List<WaterIssue> issues, String priority) {

        return issues.stream()
                .filter(issue ->
                    priority.equals(issue.getPriorityLevel()))
                .count();
    }

    private long countWorkStatus(
            List<WorkOrder> orders, String status) {

        return orders.stream()
                .filter(order ->
                    status.equals(order.getStatus()))
                .count();
    }
}