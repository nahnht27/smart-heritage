package com.university.backend.service;

import com.university.backend.dto.ArtifactResponse;
import com.university.backend.dto.ArtifactTranslationResponse;
import com.university.backend.dto.PageResponse;
import com.university.backend.entity.Artifact;
import com.university.backend.entity.ArtifactTranslation;
import com.university.backend.exception.BadRequestException;
import com.university.backend.exception.ResourceNotFoundException;
import com.university.backend.repository.ArtifactRepository;
import com.university.backend.repository.ArtifactTranslationRepository;
import com.university.backend.specification.ArtifactTranslationSpecification;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;
import java.util.regex.Pattern;

@Service
public class TranslationService {

    private static final int MAX_PAGE_SIZE = 100;
    private static final int MAX_NAME_LENGTH = 255;
    private static final int MAX_LANGUAGE_LENGTH = 16;

    // Lower-case BCP 47 style tag: vi, en, zh-cn. Mirrors the CHECK in V7.
    private static final Pattern LANGUAGE_TAG = Pattern.compile("^[a-z]{2,3}(-[a-z0-9]{2,8})*$");

    private final ArtifactTranslationRepository translationRepository;
    private final ArtifactRepository artifactRepository;

    public TranslationService(
            ArtifactTranslationRepository translationRepository,
            ArtifactRepository artifactRepository) {
        this.translationRepository = translationRepository;
        this.artifactRepository = artifactRepository;
    }

    /**
     * Admin list. With {@code missing=false} it pages over existing
     * translations (newest first); with {@code missing=true} it pages over the
     * artifacts that have no translation in {@code language} (by name).
     */
    @Transactional(readOnly = true)
    public PageResponse<ArtifactTranslationResponse> getTranslationPage(
            Integer artifactId,
            String language,
            boolean missing,
            String keyword,
            int page,
            int size) {
        validatePagination(page, size);
        if (artifactId != null && artifactId <= 0) {
            throw new BadRequestException("artifactId must be a positive integer");
        }

        String normalizedLanguage = isBlank(language) ? null : normalizeLanguage(language);
        String normalizedKeyword = isBlank(keyword) ? null : keyword.trim();

        if (missing) {
            if (normalizedLanguage == null) {
                throw new BadRequestException("language is required when missing=true");
            }
            Pageable pageable = PageRequest.of(
                    page,
                    size,
                    Sort.by(Sort.Order.asc("name"), Sort.Order.asc("artifactId")));
            Page<ArtifactTranslationResponse> result = artifactRepository
                    .findAll(ArtifactTranslationSpecification.missingLanguage(
                            artifactId, normalizedLanguage, normalizedKeyword), pageable)
                    .map(artifact -> ArtifactTranslationResponse.missing(artifact, normalizedLanguage));
            return PageResponse.from(result);
        }

        Pageable pageable = PageRequest.of(
                page,
                size,
                Sort.by(Sort.Order.desc("updatedAt"), Sort.Order.desc("id")));
        Page<ArtifactTranslationResponse> result = translationRepository
                .findAll(ArtifactTranslationSpecification.filter(
                        artifactId, normalizedLanguage, normalizedKeyword), pageable)
                .map(ArtifactTranslationResponse::from);
        return PageResponse.from(result);
    }

    /**
     * Creates the translation for (artifact, language) or replaces its text.
     * Idempotent: repeating the same call leaves one row with the same content
     * and an unchanged {@code updatedAt}.
     */
    @Transactional
    public ArtifactTranslationResponse upsertTranslation(
            Integer artifactId,
            String language,
            String name,
            String description) {
        String normalizedLanguage = normalizeLanguage(language);

        String cleanName = name == null ? "" : name.trim();
        if (cleanName.isEmpty()) {
            throw new BadRequestException("name must not be blank");
        }
        if (cleanName.length() > MAX_NAME_LENGTH) {
            throw new BadRequestException("name must not exceed " + MAX_NAME_LENGTH + " characters");
        }
        String cleanDescription = isBlank(description) ? null : description.trim();

        Artifact artifact = findArtifactOrThrow(artifactId);

        ArtifactTranslation translation = translationRepository
                .findByArtifact_ArtifactIdAndLanguage(artifactId, normalizedLanguage)
                .orElseGet(() -> {
                    ArtifactTranslation created = new ArtifactTranslation();
                    created.setArtifact(artifact);
                    created.setLanguage(normalizedLanguage);
                    return created;
                });
        translation.setName(cleanName);
        translation.setDescription(cleanDescription);

        // Flush so @PrePersist/@PreUpdate has already set updatedAt (or left it
        // alone when nothing changed) before the response is built.
        return ArtifactTranslationResponse.from(translationRepository.saveAndFlush(translation));
    }

    @Transactional
    public void deleteTranslation(Integer artifactId, String language) {
        String normalizedLanguage = normalizeLanguage(language);

        if (!artifactRepository.existsById(artifactId)) {
            throw new ResourceNotFoundException("Artifact not found with ID: " + artifactId);
        }

        ArtifactTranslation translation = translationRepository
                .findByArtifact_ArtifactIdAndLanguage(artifactId, normalizedLanguage)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Translation not found for artifact " + artifactId
                                + " in language: " + normalizedLanguage));
        translationRepository.delete(translation);
    }

    /**
     * Public read path for {@code GET /api/artifacts/{id}?lang=xx}.
     *
     * <p>Without {@code lang} the response is exactly the original artifact.
     * With {@code lang} the translated name (and description, when the
     * translation has one) replaces the original; if there is no translation for
     * that language the original-language response is returned unchanged.
     */
    @Transactional(readOnly = true)
    public ArtifactResponse getLocalizedArtifact(Artifact artifact, String lang) {
        if (isBlank(lang)) {
            return ArtifactResponse.fromEntity(artifact);
        }

        String normalizedLanguage = normalizeLanguage(lang);
        return translationRepository
                .findByArtifact_ArtifactIdAndLanguage(artifact.getArtifactId(), normalizedLanguage)
                .map(translation -> ArtifactResponse.fromEntity(artifact, translation))
                .orElseGet(() -> ArtifactResponse.fromEntity(artifact));
    }

    /**
     * Trims, lower-cases and accepts {@code _} as a separator ({@code vi_VN}),
     * then validates the result as a language tag.
     */
    public static String normalizeLanguage(String language) {
        String normalized = language == null
                ? ""
                : language.trim().toLowerCase(Locale.ROOT).replace('_', '-');

        if (normalized.length() > MAX_LANGUAGE_LENGTH || !LANGUAGE_TAG.matcher(normalized).matches()) {
            throw new BadRequestException(
                    "language must be a language tag such as 'en' or 'vi' (max "
                            + MAX_LANGUAGE_LENGTH + " characters)");
        }
        return normalized;
    }

    private Artifact findArtifactOrThrow(Integer artifactId) {
        return artifactRepository.findById(artifactId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Artifact not found with ID: " + artifactId));
    }

    private void validatePagination(int page, int size) {
        if (page < 0) {
            throw new BadRequestException("page must be greater than or equal to 0");
        }
        if (size < 1 || size > MAX_PAGE_SIZE) {
            throw new BadRequestException("size must be between 1 and " + MAX_PAGE_SIZE);
        }
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
