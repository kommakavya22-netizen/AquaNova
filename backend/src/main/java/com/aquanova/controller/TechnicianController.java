package com.aquanova.controller;

import com.aquanova.dto.request.CreateTechnicianRequest;
import com.aquanova.dto.request.UpdateTechnicianRequest;
import com.aquanova.dto.response.TechnicianResponse;
import com.aquanova.dto.response.WorkOrderResponse;
import com.aquanova.security.AquaNovaUserDetails;
import com.aquanova.service.TechnicianManagementService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/technicians")
@RequiredArgsConstructor
public class TechnicianController {

    private final TechnicianManagementService technicianManagementService;

    @GetMapping("/me")
    @PreAuthorize("hasRole('TECHNICIAN')")
    public ResponseEntity<TechnicianResponse> getMyProfile(
            @AuthenticationPrincipal AquaNovaUserDetails principal
    ) {
        return ResponseEntity.ok(technicianManagementService.getMyTechnicianProfile(principal.getUserId()));
    }

    @PostMapping
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<TechnicianResponse> createTechnician(
            @Valid @RequestBody CreateTechnicianRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(technicianManagementService.createTechnician(request));
    }

    @GetMapping
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<List<TechnicianResponse>> listTechnicians(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Boolean activeOnly
    ) {
        return ResponseEntity.ok(technicianManagementService.listTechnicians(search, activeOnly));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<TechnicianResponse> getTechnicianById(@PathVariable String id) {
        return ResponseEntity.ok(technicianManagementService.getTechnicianById(id));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<TechnicianResponse> updateTechnician(
            @PathVariable String id,
            @Valid @RequestBody UpdateTechnicianRequest request
    ) {
        return ResponseEntity.ok(technicianManagementService.updateTechnician(id, request));
    }

    @PatchMapping("/{id}/toggle-active")
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<TechnicianResponse> toggleTechnicianActive(@PathVariable String id) {
        return ResponseEntity.ok(technicianManagementService.toggleTechnicianActive(id));
    }

    @GetMapping("/{id}/work-orders")
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<List<WorkOrderResponse>> getAssignedWorkOrders(@PathVariable String id) {
        return ResponseEntity.ok(technicianManagementService.getAssignedWorkOrders(id));
    }
}
