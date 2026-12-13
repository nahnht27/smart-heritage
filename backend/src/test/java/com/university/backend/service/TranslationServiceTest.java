package com.university.backend.service;

import com.university.backend.dto.ArtifactResponse;
import com.university.backend.dto.ArtifactTranslationResponse;
import com.university.backend.dto.PageResponse;
import com.university.backend.entity.Artifact;
import com.university.backend.entity.ArtifactTranslation;
import com.university.backend.entity.HeritageSite;
import com.university.backend.exception.BadRequestException;
import com.university.backend.exception.ResourceNotFoundException;
import com.university.backend.repository.ArtifactRepository;
import com.university.backend.repository.ArtifactTranslationRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TranslationServiceTest {

    @Mock
    private ArtifactTranslationRepository translationRepository;

    @Mock
    private ArtifactRepository artifactRepository;

    @InjectMocks
    private TranslationService translationService;

    private Artifact buildArtifact(Integer id, String name, String description) {
        HeritageSite site = new HeritageSite();
        site.setSiteId(3);
        site.setName("Imperial Citadel");

        Artifact artifact = new Artifact();
        artifact.setArtifactId(id);
        artifact.setName(name);
        artifact.setDescription(description);
        artifact.setHeritageSite(site);
        return artifact;
    }

    private ArtifactTranslation buildTranslation(
            Integer id, Artifact artifact, String language, String name, String description) {
        ArtifactTranslation translation = new ArtifactTranslation();
        translation.setId(id);
        translation.setArtifact(artifact);
        translation.setLanguage(language);
        translation.setName(name);
        translation.setDescription(description);
        translation.setUpdatedAt(Instant.parse("2026-12-01T10:00:00Z"));
        return translation;
    }

    // ---------------------------------------------------------------- language

    @Test
    void normalizeLanguageTrimsLowerCasesAndAcceptsUnderscore() {
        assertEquals("en", TranslationService.normalizeLanguage("EN"));
        assertEquals("vi", TranslationService.normalizeLanguage("  vi "));
        assertEquals("vi-vn", TranslationService.normalizeLanguage("vi_VN"));
        assertEquals("zh-hant-tw", TranslationService.normalizeLanguage("zh-Hant-TW"));
    }

    @Test
    void normalizeLanguageRejectsMalformedTags() {
        for (String bad : new String[]{null, "", "   ", "e", "1a", "en us", "en--us", "-en", "en-",
                "english", "en/vi", "en;q=0.8", "abcdefghijklmnopq"}) {
            assertThrows(BadRequestException.class,
                    () -> TranslationService.normalizeLanguage(bad),
                    "should reject: " + bad);
        }
    }

    // -------------------------------------------------------------------- list

    @Test
    @SuppressWarnings("unchecked")
    void getTranslationPageReturnsExistingTranslations() {
        Artifact artifact = buildArtifact(10, "Imperial Throne", "Original");
        ArtifactTranslation translation = buildTranslation(1, artifact, "vi", "Ngai vang", "Mo ta");
        Page<ArtifactTranslation> page = new PageImpl<>(List.of(translation));
        when(translationRepository.findAll(any(Specification.class), any(Pageable.class)))
                .thenReturn(page);

        PageResponse<ArtifactTranslationResponse> result =
                translationService.getTranslationPage(10, "VI", false, " throne ", 0, 10);

        assertEquals(1, result.totalElements());
        ArtifactTranslationResponse row = result.content().get(0);
        assertEquals(1, row.id());
        assertEquals(10, row.artifactId());
        assertEquals("Imperial Throne", row.artifactName());
        assertEquals("vi", row.language());
        assertEquals("Ngai vang", row.name());
        verifyNoInteractions(artifactRepository);
    }

    @Test
    @SuppressWarnings("unchecked")
    void getTranslationPageMissingModeListsArtifactsWithoutThatLanguage() {
        Artifact artifact = buildArtifact(11, "Bronze Urn", "Original");
        when(artifactRepository.findAll(any(Specification.class), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(artifact)));

        PageResponse<ArtifactTranslationResponse> result =
                translationService.getTranslationPage(null, "EN", true, null, 0, 10);

        ArtifactTranslationResponse row = result.content().get(0);
        assertNull(row.id());
        assertEquals(11, row.artifactId());
        assertEquals("Bronze Urn", row.artifactName());
        assertEquals("en", row.language());
        assertNull(row.name());
        assertNull(row.description());
        assertNull(row.updatedAt());
        verifyNoInteractions(translationRepository);
    }

    @Test
    void getTranslationPageRejectsInvalidInput() {
        assertThrows(BadRequestException.class,
                () -> translationService.getTranslationPage(null, null, false, null, -1, 10));
        assertThrows(BadRequestException.class,
                () -> translationService.getTranslationPage(null, null, false, null, 0, 0));
        assertThrows(BadRequestException.class,
                () -> translationService.getTranslationPage(null, null, false, null, 0, 101));
        assertThrows(BadRequestException.class,
                () -> translationService.getTranslationPage(0, null, false, null, 0, 10));
        assertThrows(BadRequestException.class,
                () -> translationService.getTranslationPage(null, "not a tag", false, null, 0, 10));
        // missing=true is meaningless without a target language
        assertThrows(BadRequestException.class,
                () -> translationService.getTranslationPage(null, null, true, null, 0, 10));
        assertThrows(BadRequestException.class,
                () -> translationService.getTranslationPage(null, "  ", true, null, 0, 10));
        verifyNoInteractions(translationRepository, artifactRepository);
    }

    // ------------------------------------------------------------------ upsert

    @Test
    void upsertCreatesTranslationWhenNoneExists() {
        Artifact artifact = buildArtifact(10, "Imperial Throne", "Original");
        when(artifactRepository.findById(10)).thenReturn(Optional.of(artifact));
        when(translationRepository.findByArtifact_ArtifactIdAndLanguage(10, "vi"))
                .thenReturn(Optional.empty());
        when(translationRepository.saveAndFlush(any(ArtifactTranslation.class)))
                .thenAnswer(inv -> inv.getArgument(0));

        ArtifactTranslationResponse response =
                translationService.upsertTranslation(10, " VI ", "  Ngai vang  ", "  Mo ta  ");

        ArgumentCaptor<ArtifactTranslation> saved = ArgumentCaptor.forClass(ArtifactTranslation.class);
        verify(translationRepository).saveAndFlush(saved.capture());
        assertSame(artifact, saved.getValue().getArtifact());
        assertEquals("vi", saved.getValue().getLanguage());
        assertEquals("Ngai vang", saved.getValue().getName());
        assertEquals("Mo ta", saved.getValue().getDescription());

        assertEquals(10, response.artifactId());
        assertEquals("vi", response.language());
        assertEquals("Ngai vang", response.name());
    }

    @Test
    void upsertUpdatesTheExistingRowInsteadOfCreatingAnother() {
        Artifact artifact = buildArtifact(10, "Imperial Throne", "Original");
        ArtifactTranslation existing = buildTranslation(5, artifact, "vi", "Old name", "Old description");
        when(artifactRepository.findById(10)).thenReturn(Optional.of(artifact));
        when(translationRepository.findByArtifact_ArtifactIdAndLanguage(10, "vi"))
                .thenReturn(Optional.of(existing));
        when(translationRepository.saveAndFlush(any(ArtifactTranslation.class)))
                .thenAnswer(inv -> inv.getArgument(0));

        ArtifactTranslationResponse response =
                translationService.upsertTranslation(10, "vi", "New name", "New description");

        ArgumentCaptor<ArtifactTranslation> saved = ArgumentCaptor.forClass(ArtifactTranslation.class);
        verify(translationRepository, times(1)).saveAndFlush(saved.capture());
        assertSame(existing, saved.getValue(), "must reuse the existing row (same id)");
        assertEquals(5, response.id());
        assertEquals("New name", response.name());
        assertEquals("New description", response.description());
    }

    @Test
    void upsertStoresBlankDescriptionAsNull() {
        Artifact artifact = buildArtifact(10, "Imperial Throne", "Original");
        when(artifactRepository.findById(10)).thenReturn(Optional.of(artifact));
        when(translationRepository.findByArtifact_ArtifactIdAndLanguage(10, "en"))
                .thenReturn(Optional.empty());
        when(translationRepository.saveAndFlush(any(ArtifactTranslation.class)))
                .thenAnswer(inv -> inv.getArgument(0));

        ArtifactTranslationResponse blank =
                translationService.upsertTranslation(10, "en", "Throne", "   ");
        ArtifactTranslationResponse missing =
                translationService.upsertTranslation(10, "en", "Throne", null);

        assertNull(blank.description());
        assertNull(missing.description());
    }

    @Test
    void upsertRejectsInvalidInputBeforeTouchingTheDatabase() {
        assertThrows(BadRequestException.class,
                () -> translationService.upsertTranslation(10, "vi", null, "d"));
        assertThrows(BadRequestException.class,
                () -> translationService.upsertTranslation(10, "vi", "   ", "d"));
        assertThrows(BadRequestException.class,
                () -> translationService.upsertTranslation(10, "vi", "x".repeat(256), "d"));
        assertThrows(BadRequestException.class,
                () -> translationService.upsertTranslation(10, "not a tag", "Name", "d"));

        verifyNoInteractions(translationRepository, artifactRepository);
    }

    @Test
    void upsertThrowsNotFoundForUnknownArtifact() {
        when(artifactRepository.findById(99)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class,
                () -> translationService.upsertTranslation(99, "vi", "Name", "d"));

        verify(translationRepository, never()).saveAndFlush(any());
    }

    // ------------------------------------------------------------------ delete

    @Test
    void deleteRemovesTheTranslation() {
        Artifact artifact = buildArtifact(10, "Imperial Throne", "Original");
        ArtifactTranslation existing = buildTranslation(5, artifact, "vi", "Ngai vang", null);
        when(artifactRepository.existsById(10)).thenReturn(true);
        when(translationRepository.findByArtifact_ArtifactIdAndLanguage(10, "vi"))
                .thenReturn(Optional.of(existing));

        translationService.deleteTranslation(10, "VI");

        verify(translationRepository).delete(existing);
    }

    @Test
    void deleteThrowsNotFoundForUnknownArtifactOrMissingTranslation() {
        when(artifactRepository.existsById(99)).thenReturn(false);
        when(artifactRepository.existsById(10)).thenReturn(true);
        when(translationRepository.findByArtifact_ArtifactIdAndLanguage(10, "fr"))
                .thenReturn(Optional.empty());

        ResourceNotFoundException noArtifact = assertThrows(ResourceNotFoundException.class,
                () -> translationService.deleteTranslation(99, "vi"));
        assertTrue(noArtifact.getMessage().contains("Artifact not found"));

        ResourceNotFoundException noTranslation = assertThrows(ResourceNotFoundException.class,
                () -> translationService.deleteTranslation(10, "fr"));
        assertTrue(noTranslation.getMessage().contains("Translation not found"));

        verify(translationRepository, never()).delete(any(ArtifactTranslation.class));
    }

    @Test
    void deleteRejectsMalformedLanguage() {
        assertThrows(BadRequestException.class,
                () -> translationService.deleteTranslation(10, "not a tag"));
        verifyNoInteractions(translationRepository, artifactRepository);
    }

    // ------------------------------------------------------------ public read

    @Test
    void localizedArtifactWithoutLangIsTheOriginalAndSkipsTheTranslationLookup() {
        Artifact artifact = buildArtifact(10, "Imperial Throne", "Original description");

        ArtifactResponse noLang = translationService.getLocalizedArtifact(artifact, null);
        ArtifactResponse blankLang = translationService.getLocalizedArtifact(artifact, "  ");

        for (ArtifactResponse response : List.of(noLang, blankLang)) {
            assertEquals("Imperial Throne", response.getName());
            assertEquals("Original description", response.getDescription());
            assertNull(response.getLanguage());
        }
        verifyNoInteractions(translationRepository);
    }

    @Test
    void localizedArtifactUsesTheTranslationWhenOneExists() {
        Artifact artifact = buildArtifact(10, "Imperial Throne", "Original description");
        when(translationRepository.findByArtifact_ArtifactIdAndLanguage(10, "vi"))
                .thenReturn(Optional.of(buildTranslation(
                        1, artifact, "vi", "Ngai vang", "Mo ta tieng Viet")));

        ArtifactResponse response = translationService.getLocalizedArtifact(artifact, "VI");

        assertEquals(10, response.getArtifactId());
        assertEquals(3, response.getSiteId());
        assertEquals("Imperial Citadel", response.getSiteName());
        assertEquals("Ngai vang", response.getName());
        assertEquals("Mo ta tieng Viet", response.getDescription());
        assertEquals("vi", response.getLanguage());
    }

    @Test
    void localizedArtifactKeepsTheOriginalDescriptionWhenTheTranslationHasNone() {
        Artifact artifact = buildArtifact(10, "Imperial Throne", "Original description");
        when(translationRepository.findByArtifact_ArtifactIdAndLanguage(10, "vi"))
                .thenReturn(Optional.of(buildTranslation(1, artifact, "vi", "Ngai vang", null)));

        ArtifactResponse response = translationService.getLocalizedArtifact(artifact, "vi");

        assertEquals("Ngai vang", response.getName());
        assertEquals("Original description", response.getDescription());
    }

    @Test
    void localizedArtifactFallsBackToTheOriginalWhenThereIsNoTranslation() {
        Artifact artifact = buildArtifact(10, "Imperial Throne", "Original description");
        when(translationRepository.findByArtifact_ArtifactIdAndLanguage(10, "fr"))
                .thenReturn(Optional.empty());

        ArtifactResponse response = translationService.getLocalizedArtifact(artifact, "fr");

        assertEquals("Imperial Throne", response.getName());
        assertEquals("Original description", response.getDescription());
        assertNull(response.getLanguage(), "language is only set when a translation was applied");
    }

    @Test
    void localizedArtifactRejectsMalformedLang() {
        Artifact artifact = buildArtifact(10, "Imperial Throne", "Original description");

        assertThrows(BadRequestException.class,
                () -> translationService.getLocalizedArtifact(artifact, "not a tag"));
        verifyNoInteractions(translationRepository);
    }
}
