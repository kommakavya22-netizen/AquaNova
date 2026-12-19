package com.aquanova.dto.request;

import com.aquanova.enums.SatisfactionStatus;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class SubmitFeedbackRequest {
    @NotNull(message = "Rating is required")
    @Min(1)
    @Max(5)
    private Integer rating;

    @NotBlank(message = "Feedback comment is required")
    private String comment;

    @NotNull(message = "Satisfaction status is required")
    private SatisfactionStatus satisfactionStatus;
}
