package com.aquanova.dto.response;

import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class DashboardStatsResponse {
    private long totalReports;
    private long newReports;
    private long highPriority;
    private long mediumPriority;
    private long lowPriority;
    private long unassignedReports;
    private long activeWorkOrders;
    private long resolvedReports;
    private long estimatedLitersSaved;
}
