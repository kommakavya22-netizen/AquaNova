package com.aquanova.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PublicTrackingResponse {
    private WaterIssueResponse report;
    private WorkOrderResponse workOrder;
    private List<RepairEvidenceResponse> repairEvidence;
}
