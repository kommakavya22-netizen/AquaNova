package com.aquanova.dto.response;

import com.aquanova.enums.EvidenceType;
import lombok.Builder;
import lombok.Data;

import java.time.Instant;

@Data
@Builder
public class RepairEvidenceResponse {
    private String id;
    private String workOrderId;
    private String issueId;
    private String technicianId;
    private String technicianName;
    private EvidenceType evidenceType;
    private String imageUrl;
    private String description;
    private Instant uploadedAt;
}
