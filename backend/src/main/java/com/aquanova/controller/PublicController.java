package com.aquanova.controller;

import com.aquanova.dto.response.DashboardStatsResponse;
import com.aquanova.dto.response.PublicTrackingResponse;
import com.aquanova.dto.response.WaterIssueResponse;
import com.aquanova.service.AnalyticsService;
import com.aquanova.service.WaterIssueService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/public")
@RequiredArgsConstructor
public class PublicController {

    private final AnalyticsService analyticsService;
    private final WaterIssueService waterIssueService;

    @GetMapping("/stats")
    public ResponseEntity<DashboardStatsResponse> getPublicStats() {
        return ResponseEntity.ok(analyticsService.getDashboardStats());
    }

    @GetMapping("/reports/{id}")
    public ResponseEntity<WaterIssueResponse> trackPublicReport(@PathVariable String id) {
        return ResponseEntity.ok(waterIssueService.getPublicReportById(id));
    }

    @GetMapping("/reports/{id}/tracking")
    public ResponseEntity<PublicTrackingResponse> trackPublicReportFull(@PathVariable String id) {
        return ResponseEntity.ok(waterIssueService.getPublicReportTracking(id));
    }
}
