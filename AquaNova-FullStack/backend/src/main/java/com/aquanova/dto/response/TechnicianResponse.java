package com.aquanova.dto.response;

import com.aquanova.enums.TechnicianAvailability;
import lombok.Builder;
import lombok.Data;

import java.time.Instant;

@Data
@Builder
public class TechnicianResponse {
    private String id;
    private String userId;
    private String name;
    private String fullName;
    private String email;
    private String phone;
    private String assignedArea;
    private String area;
    private String specialization;
    private String specialty;
    private TechnicianAvailability availabilityStatus;
    private TechnicianAvailability availability;
    private boolean active;
    private int maxConcurrentJobs;
    private long assignedOrdersCount;
    private long activeJobsCount;
    private long completedJobsCount;
    private Instant createdAt;
}
