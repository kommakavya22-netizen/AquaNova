package com.sample.aquanova.controllers;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.sample.aquanova.dto.CompletionRequest;
import com.sample.aquanova.dto.WorkOrderRequest;
import com.sample.aquanova.models.WorkOrder;
import com.sample.aquanova.security.CurrentUserService;
import com.sample.aquanova.services.WorkOrderService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/work-orders")
@CrossOrigin(origins = "*")
public class WorkOrderController {

    private final WorkOrderService workOrderService;
    private final CurrentUserService currentUserService;

    public WorkOrderController(
            WorkOrderService workOrderService,
            CurrentUserService currentUserService) {

        this.workOrderService = workOrderService;
        this.currentUserService = currentUserService;
    }

    @PostMapping("/assign")
    public ResponseEntity<WorkOrder> assignTechnician(
            @Valid @RequestBody WorkOrderRequest request) {

        currentUserService.requireRole("COORDINATOR");

        Long coordinatorId =
                currentUserService.getCurrentUserId();

        WorkOrder workOrder =
                workOrderService.assignTechnician(
                        request, coordinatorId);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(workOrder);
    }

    @GetMapping("/my-assignments")
    public ResponseEntity<List<WorkOrder>>
            getMyAssignments() {

        currentUserService.requireRole("TECHNICIAN");

        Long technicianId =
                currentUserService.getCurrentUserId();

        return ResponseEntity.ok(
                workOrderService.getTechnicianAssignments(
                        technicianId));
    }

    @PutMapping("/{workOrderId}/start")
    public ResponseEntity<WorkOrder> startRepair(
            @PathVariable Long workOrderId) {

        currentUserService.requireRole("TECHNICIAN");

        return ResponseEntity.ok(
                workOrderService.updateWorkStatus(
                        workOrderId, "IN_PROGRESS"));
    }

    @PostMapping("/{workOrderId}/submit-completion")
    public ResponseEntity<WorkOrder> submitCompletion(
            @PathVariable Long workOrderId,
            @Valid @RequestBody CompletionRequest request) {

        currentUserService.requireRole("TECHNICIAN");

        return ResponseEntity.ok(
                workOrderService.submitCompletion(
                        workOrderId, request));
    }
}