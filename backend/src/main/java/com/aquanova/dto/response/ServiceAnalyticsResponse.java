package com.aquanova.dto.response;

import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class ServiceAnalyticsResponse {
    private List<CategoryMetric> byCategory;
    private List<PriorityMetric> byPriority;
    private List<WardMetric> byWard;
    private double averageCitizenRating;
    private long totalFeedbackCount;

    @Data
    @Builder
    public static class CategoryMetric {
        private String category;
        private long count;
    }

    @Data
    @Builder
    public static class PriorityMetric {
        private String label;
        private long count;
        private String colorHex;
    }

    @Data
    @Builder
    public static class WardMetric {
        private String ward;
        private long open;
        private long resolved;
    }
}
