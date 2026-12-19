package com.aquanova.controller;

import com.aquanova.dto.response.DashboardStatsResponse;
import com.aquanova.dto.response.ServiceAnalyticsResponse;
import com.aquanova.service.AnalyticsService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/analytics")
@PreAuthorize("hasRole('COORDINATOR')")
@RequiredArgsConstructor
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    @GetMapping("/dashboard")
    public ResponseEntity<DashboardStatsResponse> getDashboardStats() {
        return ResponseEntity.ok(analyticsService.getDashboardStats());
    }

    @GetMapping("/service")
    public ResponseEntity<ServiceAnalyticsResponse> getServiceAnalytics() {
        return ResponseEntity.ok(analyticsService.getServiceAnalytics());
    }
}
