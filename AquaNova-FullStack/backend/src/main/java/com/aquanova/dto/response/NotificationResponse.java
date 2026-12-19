package com.aquanova.dto.response;

import com.aquanova.enums.NotificationLevel;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Builder;
import lombok.Data;

import java.time.Instant;

@Data
@Builder
public class NotificationResponse {
    private String id;
    private String targetRole;
    private String targetUserId;
    private String reportId;
    private String title;
    private String message;
    private Instant createdAt;

    @JsonProperty("read")
    private boolean readFlag;

    private NotificationLevel level;
}
