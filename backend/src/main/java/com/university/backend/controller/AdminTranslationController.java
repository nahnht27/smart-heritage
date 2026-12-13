package com.university.backend.controller;

import com.university.backend.dto.ApiResponse;
import com.university.backend.dto.ArtifactTranslationRequest;
import com.university.backend.dto.ArtifactTranslationResponse;
import com.university.backend.dto.PageResponse;
import com.university.backend.service.TranslationService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminTranslationController {

    private final TranslationService translationService;

    public AdminTranslationController(TranslationService translationService) {
        this.translationService = translationService;
    }

    @GetMapping("/translations")
    public ResponseEntity<ApiResponse<PageResponse<ArtifactTranslationResponse>>> getTranslations(
            @RequestParam(required = false) Integer artifactId,
            @RequestParam(required = false) String language,
            @RequestParam(defaultValue = "false") boolean missing,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(ApiResponse.success(
                "Translations retrieved successfully",
                translationService.getTranslationPage(artifactId, language, missing, q, page, size)));
    }

    @PutMapping("/artifacts/{artifactId}/translations/{language}")
    public ResponseEntity<ApiResponse<ArtifactTranslationResponse>> upsertTranslation(
            @PathVariable Integer artifactId,
            @PathVariable String language,
            @Valid @RequestBody ArtifactTranslationRequest request) {
        return ResponseEntity.ok(ApiResponse.success(
                "Translation saved successfully",
                translationService.upsertTranslation(
                        artifactId, language, request.name(), request.description())));
    }

    @DeleteMapping("/artifacts/{artifactId}/translations/{language}")
    public ResponseEntity<ApiResponse<Void>> deleteTranslation(
            @PathVariable Integer artifactId,
            @PathVariable String language) {
        translationService.deleteTranslation(artifactId, language);
        return ResponseEntity.ok(ApiResponse.success("Translation deleted successfully", null));
    }
}
