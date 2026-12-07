package com.university.backend.dto;

import com.university.backend.entity.Feedback;
import com.university.backend.entity.FeedbackStatus;

import java.time.Instant;
import java.util.UUID;

public record FeedbackResponse(
        Integer id,
        Integer artifactId,
        String artifactName,
        UUID visitorId,
        Integer rating,
        String comment,
        String language,
        FeedbackStatus status,
        Instant createdAt,
        Instant moderatedAt,
        String moderatedBy
) {
    public static FeedbackResponse from(Feedback feedback) {
        Integer artifactId = feedback.getArtifact() != null ? feedback.getArtifact().getArtifactId() : null;
        String artifactName = feedback.getArtifact() != null ? feedback.getArtifact().getName() : null;
        return new FeedbackResponse(
                feedback.getId(),
                artifactId,
                artifactName,
                feedback.getVisitorId(),
                feedback.getRating(),
                feedback.getComment(),
                feedback.getLanguage(),
                feedback.getStatus(),
                feedback.getCreatedAt(),
                feedback.getModeratedAt(),
                feedback.getModeratedBy()
        );
    }
}
