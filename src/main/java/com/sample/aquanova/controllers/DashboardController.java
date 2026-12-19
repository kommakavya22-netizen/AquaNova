package com.sample.aquanova.controllers;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.sample.aquanova.models.WorkOrder;
import com.sample.aquanova.services.DashboardService;

@RestController
@RequestMapping("/api/dashboard")
@CrossOrigin(origins = "*")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(
            DashboardService dashboardService) {

        this.dashboardService = dashboardService;
    }

    @GetMapping("/coordinator")
    public ResponseEntity<Map<String, Object>> coordinator() {

        return ResponseEntity.ok(
                dashboardService.getCoordinatorDashboard());
    }

    @GetMapping("/citizen")
    public ResponseEntity<Map<String, Object>> citizen() {

        return ResponseEntity.ok(
                dashboardService.getCitizenDashboard());
    }

    @GetMapping("/technician")
    public ResponseEntity<Map<String, Object>> technician() {

        return ResponseEntity.ok(
                dashboardService.getTechnicianDashboard());
    }

    @GetMapping("/technicians")
    public ResponseEntity<List<Map<String, Object>>>
            technicians() {

        return ResponseEntity.ok(
                dashboardService.getTechnicians());
    }

    @GetMapping("/pending-verifications")
    public ResponseEntity<List<WorkOrder>>
            pendingVerifications() {

        return ResponseEntity.ok(
                dashboardService.getPendingVerifications());
    }
}