package com.university.backend.dto;

import com.university.backend.entity.FeedbackStatus;
import jakarta.validation.constraints.NotNull;

public record UpdateFeedbackStatusRequest(
        @NotNull(message = "status must not be null")
        FeedbackStatus status
) {
}
