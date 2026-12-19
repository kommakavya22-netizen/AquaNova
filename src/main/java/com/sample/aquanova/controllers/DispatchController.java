package com.sample.aquanova.controllers;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.sample.aquanova.dto.DispatchDecisionResponse;
import com.sample.aquanova.dto.TechnicianWorkloadResponse;
import com.sample.aquanova.services.DispatchDecisionService;

@RestController
@RequestMapping("/api/dispatch")
public class DispatchController {

    private final DispatchDecisionService dispatchDecisionService;

    public DispatchController(
            DispatchDecisionService dispatchDecisionService) {
        this.dispatchDecisionService = dispatchDecisionService;
    }

    @GetMapping("/technicians")
    public ResponseEntity<List<TechnicianWorkloadResponse>>
            getTechnicianWorkloads() {
        return ResponseEntity.ok(
                dispatchDecisionService.getTechnicianWorkloads());
    }

    @GetMapping("/decisions")
    public ResponseEntity<List<DispatchDecisionResponse>>
            getDecisions() {
        return ResponseEntity.ok(
                dispatchDecisionService.getDecisions());
    }
}
