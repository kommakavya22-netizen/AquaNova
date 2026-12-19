package com.sample.aquanova.controllers;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.sample.aquanova.models.WaterIssue;
import com.sample.aquanova.services.PriorityRankingService;

@RestController
@RequestMapping("/api/priority")
@CrossOrigin(origins = "*")
public class PriorityController {

    private final PriorityRankingService priorityRankingService;

    public PriorityController(
            PriorityRankingService priorityRankingService) {

        this.priorityRankingService = priorityRankingService;
    }

    @GetMapping("/ranked")
    public ResponseEntity<List<WaterIssue>> getRankedIncidents() {

        return ResponseEntity.ok(
                priorityRankingService.getRankedIncidents());
    }

    @GetMapping("/level/{priority}")
    public ResponseEntity<List<WaterIssue>> getByPriority(
            @PathVariable String priority) {

        return ResponseEntity.ok(
                priorityRankingService
                    .getIncidentsByPriority(priority));
    }
}