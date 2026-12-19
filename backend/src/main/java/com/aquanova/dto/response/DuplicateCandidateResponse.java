package com.aquanova.dto.response;

import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class DuplicateCandidateResponse {
    private WaterIssueResponse candidateReport;
    private int similarityPercent;
    private int distanceMeters;
    private List<String> matchReasons;
}
