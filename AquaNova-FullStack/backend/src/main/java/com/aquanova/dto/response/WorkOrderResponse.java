package com.aquanova.dto.response;

import com.aquanova.enums.WorkOrderStatus;
import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.util.List;

@Data
@Builder
public class WorkOrderResponse {
    private String id;
    private String reportId;
    private String technicianId;
    private String technicianName;
    private String assignedById;
    private String assignedByName;
    private Instant assignedAt;
    private String targetCompletionDate;
    private WorkOrderStatus status;
    private int progressPercent;
    private String inspectionNotes;
    private String repairNotes;
    private String materialsUsed;
    private String resolutionNotes;
    private Instant completionTimestamp;
    private String beforePhotoUrl;
    private String afterPhotoUrl;
    private Instant acceptedAt;
    private Instant startedAt;
    private Instant completedAt;
    private List<AssignmentRecordResponse> assignmentHistory;

    @Data
    @Builder
    public static class AssignmentRecordResponse {
        private String id;
        private String technicianId;
        private String technicianName;
        private String assignedBy;
        private Instant assignedAt;
        private String targetCompletionDate;
        private String note;
    }
}
