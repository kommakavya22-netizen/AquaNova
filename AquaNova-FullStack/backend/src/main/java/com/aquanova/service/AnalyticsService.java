package com.aquanova.service;

import com.aquanova.dto.response.DashboardStatsResponse;
import com.aquanova.dto.response.ServiceAnalyticsResponse;

public interface AnalyticsService {
    DashboardStatsResponse getDashboardStats();
    ServiceAnalyticsResponse getServiceAnalytics();
}
