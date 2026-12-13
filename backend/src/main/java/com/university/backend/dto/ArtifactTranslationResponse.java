package com.university.backend.dto;

import com.university.backend.entity.Artifact;
import com.university.backend.entity.ArtifactTranslation;

import java.time.Instant;

/**
 * One row of the admin translation list.
 *
 * <p>For an existing translation every field is filled. In the "missing
 * translation" view ({@code missing=true}) the row stands for an artifact that
 * has no translation in {@code language} yet: {@code id}, {@code name},
 * {@code description} and {@code updatedAt} are {@code null}.
 */
public record ArtifactTranslationResponse(
        Integer id,
        Integer artifactId,
        String artifactName,
        String language,
        String name,
        String description,
        Instant updatedAt
) {
    public static ArtifactTranslationResponse from(ArtifactTranslation translation) {
        Artifact artifact = translation.getArtifact();
        return new ArtifactTranslationResponse(
                translation.getId(),
                artifact.getArtifactId(),
                artifact.getName(),
                translation.getLanguage(),
                translation.getName(),
                translation.getDescription(),
                translation.getUpdatedAt()
        );
    }

    public static ArtifactTranslationResponse missing(Artifact artifact, String language) {
        return new ArtifactTranslationResponse(
                null,
                artifact.getArtifactId(),
                artifact.getName(),
                language,
                null,
                null,
                null
        );
    }
}
