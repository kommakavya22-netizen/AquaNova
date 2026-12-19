package com.aquanova.entity;

import com.aquanova.enums.SatisfactionStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import lombok.*;

import java.time.Instant;

@Embeddable
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CitizenFeedbackEmbeddable {

    @Column(name = "feedback_rating")
    private Integer rating;

    @Column(name = "feedback_comment", columnDefinition = "TEXT")
    private String comment;

    @Enumerated(EnumType.STRING)
    @Column(name = "feedback_satisfaction", length = 30)
    private SatisfactionStatus satisfactionStatus;

    @Column(name = "feedback_submitted_at")
    private Instant submittedAt;
}
