package com.aquanova.dto.response;

import com.aquanova.enums.*;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.util.List;

@Data
@Builder
public class WaterIssueResponse {
    private String id;
    private IssueCategory category;
    private String description;
    private String area;
    private String address;
    private Double latitude;
    private Double longitude;
    private AffectedFacility affectedFacility;
    private ReportedSeverity reportedSeverity;
    private String observedDate;
    private String observedTime;
    private String photoUrl;
    private String reporterId;
    private String reporterName;
    private String reporterEmail;
    private String reporterPhone;
    private Instant submittedAt;
    private Instant updatedAt;
    private PriorityLevel suggestedPriority;
    private int suggestedPriorityScore;
    private List<String> suggestedPriorityReasons;
    private PriorityLevel finalPriority;
    private boolean priorityOverridden;
    private String priorityOverrideReason;
    private IssueStatus status;
    private String coordinatorNotes;
    private String assignedTechnicianId;
    private String assignedTechnicianName;
    private String workOrderId;

    @JsonProperty("isDuplicate")
    private boolean duplicate;

    private String canonicalReportId;
    private List<String> linkedDuplicateIds;
    private int reopenCount;
    private List<ReopenRequestResponse> reopenHistory;
    private CitizenFeedbackResponse feedback;
    private List<ActivityHistoryResponse> activityHistory;

    @Data
    @Builder
    public static class ReopenRequestResponse {
        private String id;
        private Instant requestedAt;
        private String requestedBy;
        private String reason;
    }

    @Data
    @Builder
    public static class CitizenFeedbackResponse {
        private Integer rating;
        private String comment;
        private SatisfactionStatus satisfactionStatus;
        private Instant submittedAt;
    }

    @Data
    @Builder
    public static class ActivityHistoryResponse {
        private String id;
        private String reportId;
        private Instant timestamp;
        private String actorId;
        private String actorName;
        private String actorRole;
        private ActionType actionType;
        private String summary;
        private String details;
        private String previousValue;
        private String newValue;
    }
}
