package com.aquanova.controller;

import com.aquanova.dto.request.AdvanceWorkOrderRequest;
import com.aquanova.dto.request.UploadRepairEvidenceRequest;
import com.aquanova.dto.response.RepairEvidenceResponse;
import com.aquanova.dto.response.WorkOrderResponse;
import com.aquanova.enums.EvidenceType;
import com.aquanova.security.AquaNovaUserDetails;
import com.aquanova.service.WorkOrderService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class WorkOrderController {

    private final WorkOrderService workOrderService;

    @GetMapping("/work-orders")
    @PreAuthorize("hasAnyRole('COORDINATOR','TECHNICIAN','CITIZEN')")
    public ResponseEntity<List<WorkOrderResponse>> getWorkOrders(
            @AuthenticationPrincipal AquaNovaUserDetails principal
    ) {
        return ResponseEntity.ok(workOrderService.getWorkOrders(principal.getUser()));
    }

    @GetMapping("/repair-evidence")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<RepairEvidenceResponse>> getAccessibleEvidence(
            @AuthenticationPrincipal AquaNovaUserDetails principal
    ) {
        return ResponseEntity.ok(workOrderService.getAllAccessibleEvidence(principal.getUser()));
    }

    @GetMapping("/work-orders/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<WorkOrderResponse> getWorkOrderById(
            @PathVariable String id,
            @AuthenticationPrincipal AquaNovaUserDetails principal
    ) {
        return ResponseEntity.ok(workOrderService.getWorkOrderById(id, principal.getUser()));
    }

    @PatchMapping("/work-orders/{id}/status")
    @PreAuthorize("hasRole('TECHNICIAN')")
    public ResponseEntity<WorkOrderResponse> advanceWorkOrder(
            @PathVariable String id,
            @Valid @RequestBody AdvanceWorkOrderRequest request,
            @AuthenticationPrincipal AquaNovaUserDetails principal
    ) {
        return ResponseEntity.ok(workOrderService.advanceWorkOrder(id, request, principal.getUser()));
    }

    @GetMapping("/work-orders/{id}/evidence")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<RepairEvidenceResponse>> getEvidenceForWorkOrder(
            @PathVariable String id,
            @AuthenticationPrincipal AquaNovaUserDetails principal
    ) {
        return ResponseEntity.ok(workOrderService.getEvidenceForWorkOrder(id, principal.getUser()));
    }

    @GetMapping("/reports/{reportId}/evidence")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<RepairEvidenceResponse>> getEvidenceForReport(
            @PathVariable String reportId,
            @AuthenticationPrincipal AquaNovaUserDetails principal
    ) {
        return ResponseEntity.ok(workOrderService.getEvidenceForReport(reportId, principal.getUser()));
    }

    @PostMapping(value = "/work-orders/{id}/evidence", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('TECHNICIAN')")
    public ResponseEntity<RepairEvidenceResponse> uploadMultipartEvidence(
            @PathVariable String id,
            @RequestParam("evidenceType") EvidenceType evidenceType,
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "description", required = false) String description,
            @AuthenticationPrincipal AquaNovaUserDetails principal
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(workOrderService.addEvidenceFromMultipart(id, evidenceType, file, description, principal.getUser()));
    }

    @PostMapping(value = "/work-orders/{id}/evidence", consumes = MediaType.APPLICATION_JSON_VALUE)
    @PreAuthorize("hasRole('TECHNICIAN')")
    public ResponseEntity<RepairEvidenceResponse> addUrlEvidence(
            @PathVariable String id,
            @Valid @RequestBody UploadRepairEvidenceRequest request,
            @AuthenticationPrincipal AquaNovaUserDetails principal
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(workOrderService.addEvidenceFromUrl(id, request, principal.getUser()));
    }

    @DeleteMapping("/repair-evidence/{id}")
    @PreAuthorize("hasRole('TECHNICIAN')")
    public ResponseEntity<Void> removeEvidence(
            @PathVariable String id,
            @AuthenticationPrincipal AquaNovaUserDetails principal
    ) {
        workOrderService.removeEvidence(id, principal.getUser());
        return ResponseEntity.noContent().build();
    }
}
