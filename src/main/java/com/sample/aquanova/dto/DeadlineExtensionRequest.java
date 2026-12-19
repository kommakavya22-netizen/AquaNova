package com.sample.aquanova.dto;

import java.time.LocalDateTime;

import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record DeadlineExtensionRequest(
        @NotNull @Future LocalDateTime newDeadline,
        @NotBlank String reason) {
}
