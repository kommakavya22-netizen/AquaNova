package com.aquanova.dto.request;

import com.aquanova.enums.WorkOrderStatus;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.Instant;

@Data
public class AdvanceWorkOrderRequest {
    @NotNull(message = "Next work order status is required")
    private WorkOrderStatus nextStatus;

    @Min(0)
    @Max(100)
    private Integer progressPercent;

    private String inspectionNotes;
    private String repairNotes;
    private String materialsUsed;
    private String resolutionNotes;
    private Instant completionTimestamp;
    private String beforePhotoUrl;
    private String afterPhotoUrl;
}
