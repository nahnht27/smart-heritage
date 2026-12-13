package com.university.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Body of {@code PUT /api/admin/artifacts/{id}/translations/{lang}}. The
 * language comes from the path, so it is not part of the body.
 */
public record ArtifactTranslationRequest(
        @NotBlank(message = "name must not be blank")
        @Size(max = 255, message = "name must not exceed 255 characters")
        String name,

        String description
) {
}
