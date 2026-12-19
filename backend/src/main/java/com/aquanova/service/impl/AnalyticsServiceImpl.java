package com.aquanova.service.impl;

import com.aquanova.dto.response.DashboardStatsResponse;
import com.aquanova.dto.response.ServiceAnalyticsResponse;
import com.aquanova.entity.WaterIssue;
import com.aquanova.enums.IssueCategory;
import com.aquanova.enums.IssueStatus;
import com.aquanova.enums.PriorityLevel;
import com.aquanova.enums.WorkOrderStatus;
import com.aquanova.repository.WaterIssueRepository;
import com.aquanova.repository.WorkOrderRepository;
import com.aquanova.service.AnalyticsService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AnalyticsServiceImpl implements AnalyticsService {

    private static final List<String> MUNICIPAL_AREAS = List.of(
            "Harbor District",
            "Northgate Ward",
            "Central Civic Plaza",
            "Eastside Industrial",
            "Riverside Commons",
            "Westbrook Heights"
    );

    private final WaterIssueRepository waterIssueRepository;
    private final WorkOrderRepository workOrderRepository;

    @Override
    @Transactional(readOnly = true)
    public DashboardStatsResponse getDashboardStats() {
        List<WaterIssue> reports = waterIssueRepository.findAll();

        long total = reports.size();
        long newReports = reports.stream().filter(r -> r.getStatus() == IssueStatus.SUBMITTED).count();
        long high = reports.stream()
                .filter(r -> r.getFinalPriority() == PriorityLevel.HIGH && r.getStatus() != IssueStatus.RESOLVED)
                .count();
        long medium = reports.stream()
                .filter(r -> r.getFinalPriority() == PriorityLevel.MEDIUM && r.getStatus() != IssueStatus.RESOLVED)
                .count();
        long low = reports.stream()
                .filter(r -> r.getFinalPriority() == PriorityLevel.LOW && r.getStatus() != IssueStatus.RESOLVED)
                .count();
        long unassigned = reports.stream()
                .filter(r -> r.getAssignedTechnicianId() == null && r.getStatus() != IssueStatus.RESOLVED)
                .count();
        long activeWo = workOrderRepository.findAll().stream()
                .filter(w -> w.getStatus() != WorkOrderStatus.RESOLVED)
                .count();
        long resolved = reports.stream().filter(r -> r.getStatus() == IssueStatus.RESOLVED).count();

        return DashboardStatsResponse.builder()
                .totalReports(total)
                .newReports(newReports)
                .highPriority(high)
                .mediumPriority(medium)
                .lowPriority(low)
                .unassignedReports(unassigned)
                .activeWorkOrders(activeWo)
                .resolvedReports(resolved)
                .estimatedLitersSaved(resolved * 3200L)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public ServiceAnalyticsResponse getServiceAnalytics() {
        List<WaterIssue> reports = waterIssueRepository.findAll();

        List<ServiceAnalyticsResponse.CategoryMetric> byCategory = Arrays.stream(IssueCategory.values())
                .map(cat -> ServiceAnalyticsResponse.CategoryMetric.builder()
                        .category(cat.name())
                        .count(reports.stream().filter(r -> r.getCategory() == cat).count())
                        .build())
                .toList();

        List<ServiceAnalyticsResponse.PriorityMetric> byPriority = List.of(
                ServiceAnalyticsResponse.PriorityMetric.builder()
                        .label("HIGH")
                        .count(reports.stream().filter(r -> r.getFinalPriority() == PriorityLevel.HIGH && r.getStatus() != IssueStatus.RESOLVED).count())
                        .colorHex("#DC2626")
                        .build(),
                ServiceAnalyticsResponse.PriorityMetric.builder()
                        .label("MEDIUM")
                        .count(reports.stream().filter(r -> r.getFinalPriority() == PriorityLevel.MEDIUM && r.getStatus() != IssueStatus.RESOLVED).count())
                        .colorHex("#F59E0B")
                        .build(),
                ServiceAnalyticsResponse.PriorityMetric.builder()
                        .label("LOW")
                        .count(reports.stream().filter(r -> r.getFinalPriority() == PriorityLevel.LOW && r.getStatus() != IssueStatus.RESOLVED).count())
                        .colorHex("#16A34A")
                        .build(),
                ServiceAnalyticsResponse.PriorityMetric.builder()
                        .label("RESOLVED")
                        .count(reports.stream().filter(r -> r.getStatus() == IssueStatus.RESOLVED).count())
                        .colorHex("#2563EB")
                        .build()
        );

        List<ServiceAnalyticsResponse.WardMetric> byWard = MUNICIPAL_AREAS.stream()
                .map(area -> ServiceAnalyticsResponse.WardMetric.builder()
                        .ward(area)
                        .open(reports.stream().filter(r -> area.equals(r.getArea()) && r.getStatus() != IssueStatus.RESOLVED).count())
                        .resolved(reports.stream().filter(r -> area.equals(r.getArea()) && r.getStatus() == IssueStatus.RESOLVED).count())
                        .build())
                .toList();

        List<Integer> ratings = reports.stream()
                .filter(r -> r.getFeedback() != null && r.getFeedback().getRating() != null)
                .map(r -> r.getFeedback().getRating())
                .toList();
        double avgRating = ratings.isEmpty()
                ? 0.0
                : ratings.stream().mapToInt(Integer::intValue).average().orElse(0.0);

        return ServiceAnalyticsResponse.builder()
                .byCategory(byCategory)
                .byPriority(byPriority)
                .byWard(byWard)
                .averageCitizenRating(Math.round(avgRating * 100.0) / 100.0)
                .totalFeedbackCount(ratings.size())
                .build();
    }
}
