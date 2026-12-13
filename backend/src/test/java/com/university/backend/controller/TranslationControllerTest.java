package com.university.backend.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.university.backend.entity.Artifact;
import com.university.backend.entity.ArtifactTranslation;
import com.university.backend.entity.HeritageSite;
import com.university.backend.repository.ArtifactRepository;
import com.university.backend.repository.ArtifactTranslationRepository;
import com.university.backend.repository.BeaconRepository;
import com.university.backend.repository.FeedbackRepository;
import com.university.backend.repository.HeritageSiteRepository;
import com.university.backend.repository.MultimediaRepository;
import com.university.backend.repository.VisitorInteractionRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.Set;
import java.util.TreeSet;

import static org.hamcrest.Matchers.hasSize;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class TranslationControllerTest {

    private static final String VI_URL = "/api/admin/artifacts/{id}/translations/vi";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private ArtifactTranslationRepository translationRepository;

    @Autowired
    private FeedbackRepository feedbackRepository;

    @Autowired
    private VisitorInteractionRepository visitorInteractionRepository;

    @Autowired
    private BeaconRepository beaconRepository;

    @Autowired
    private MultimediaRepository multimediaRepository;

    @Autowired
    private ArtifactRepository artifactRepository;

    @Autowired
    private HeritageSiteRepository heritageSiteRepository;

    private Artifact throne;
    private Artifact urn;

    @BeforeEach
    void setUp() {
        cleanUp();

        HeritageSite site = new HeritageSite();
        site.setName("Imperial Citadel");
        site = heritageSiteRepository.save(site);

        Artifact a1 = new Artifact();
        a1.setName("Royal Throne");
        a1.setDescription("Original throne description");
        a1.setHeritageSite(site);
        throne = artifactRepository.save(a1);

        Artifact a2 = new Artifact();
        a2.setName("Bronze Urn");
        a2.setDescription("Original urn description");
        a2.setHeritageSite(site);
        urn = artifactRepository.save(a2);
    }

    @AfterEach
    void tearDown() {
        cleanUp();
    }

    private void cleanUp() {
        translationRepository.deleteAll();
        feedbackRepository.deleteAll();
        visitorInteractionRepository.deleteAll();
        beaconRepository.deleteAll();
        multimediaRepository.deleteAll();
        artifactRepository.deleteAll();
        heritageSiteRepository.deleteAll();
    }

    private ArtifactTranslation saveTranslation(Artifact artifact, String language, String name, String description) {
        ArtifactTranslation translation = new ArtifactTranslation();
        translation.setArtifact(artifact);
        translation.setLanguage(language);
        translation.setName(name);
        translation.setDescription(description);
        return translationRepository.save(translation);
    }

    private static String body(String name, String description) {
        String descriptionJson = description == null ? "null" : "\"" + description + "\"";
        return "{\"name\":\"" + name + "\",\"description\":" + descriptionJson + "}";
    }

    // --------------------------------------------------------------- security

    @Test
    void unauthenticatedRequestsReturn401() throws Exception {
        mockMvc.perform(get("/api/admin/translations"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(put(VI_URL, throne.getArtifactId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("Ngai vang", null)))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(delete(VI_URL, throne.getArtifactId()))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(roles = "VISITOR")
    void nonAdminRoleReturns403() throws Exception {
        mockMvc.perform(get("/api/admin/translations"))
                .andExpect(status().isForbidden());

        mockMvc.perform(put(VI_URL, throne.getArtifactId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("Ngai vang", null)))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete(VI_URL, throne.getArtifactId()))
                .andExpect(status().isForbidden());

        assertEquals(0, translationRepository.count());
    }

    // ------------------------------------------------------------------ upsert

    @Test
    @WithMockUser(roles = "ADMIN")
    void putCreatesTranslationAndNormalizesLanguage() throws Exception {
        mockMvc.perform(put("/api/admin/artifacts/{id}/translations/{lang}", throne.getArtifactId(), "VI")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("  Ngai vang  ", "Mo ta tieng Viet")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.id").isNumber())
                .andExpect(jsonPath("$.data.artifactId").value(throne.getArtifactId()))
                .andExpect(jsonPath("$.data.artifactName").value("Royal Throne"))
                .andExpect(jsonPath("$.data.language").value("vi"))
                .andExpect(jsonPath("$.data.name").value("Ngai vang"))
                .andExpect(jsonPath("$.data.description").value("Mo ta tieng Viet"))
                .andExpect(jsonPath("$.data.updatedAt").isNotEmpty());

        assertEquals(1, translationRepository.count());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void putIsIdempotentAndUpdatesInPlace() throws Exception {
        String payload = body("Ngai vang", "Mo ta");

        JsonNode first = putAndRead(throne.getArtifactId(), "vi", payload);
        Thread.sleep(5);
        JsonNode repeated = putAndRead(throne.getArtifactId(), "vi", payload);

        // Same request twice: one row, same id, nothing changed (not even updatedAt).
        assertEquals(1, translationRepository.count());
        assertEquals(first.path("id").asInt(), repeated.path("id").asInt());
        assertEquals(first.path("updatedAt").asText(), repeated.path("updatedAt").asText());
        assertEquals(first.path("name").asText(), repeated.path("name").asText());

        // Different content for the same (artifact, language): replaces, not appends.
        Thread.sleep(5);
        JsonNode changed = putAndRead(throne.getArtifactId(), "vi", body("Ngai vua", "Mo ta moi"));

        assertEquals(1, translationRepository.count());
        assertEquals(first.path("id").asInt(), changed.path("id").asInt());
        assertEquals("Ngai vua", changed.path("name").asText());
        assertEquals("Mo ta moi", changed.path("description").asText());
        assertNotEquals(first.path("updatedAt").asText(), changed.path("updatedAt").asText());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void sameArtifactCanHaveOneTranslationPerLanguage() throws Exception {
        putAndRead(throne.getArtifactId(), "vi", body("Ngai vang", null));
        putAndRead(throne.getArtifactId(), "en", body("Golden throne", null));
        putAndRead(urn.getArtifactId(), "vi", body("Binh dong", null));

        assertEquals(3, translationRepository.count());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void putValidationErrorsReturn400() throws Exception {
        int id = throne.getArtifactId();

        // blank name
        mockMvc.perform(put(VI_URL, id).contentType(MediaType.APPLICATION_JSON)
                        .content(body("   ", "d")))
                .andExpect(status().isBadRequest());
        // name missing
        mockMvc.perform(put(VI_URL, id).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"description\":\"d\"}"))
                .andExpect(status().isBadRequest());
        // name longer than 255
        mockMvc.perform(put(VI_URL, id).contentType(MediaType.APPLICATION_JSON)
                        .content(body("x".repeat(256), "d")))
                .andExpect(status().isBadRequest());
        // malformed JSON
        mockMvc.perform(put(VI_URL, id).contentType(MediaType.APPLICATION_JSON)
                        .content("{not json"))
                .andExpect(status().isBadRequest());
        // malformed language tag
        mockMvc.perform(put("/api/admin/artifacts/{id}/translations/{lang}", id, "not-a-valid-language-tag")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("Name", null)))
                .andExpect(status().isBadRequest());
        // non-numeric artifact id
        mockMvc.perform(put("/api/admin/artifacts/abc/translations/vi")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("Name", null)))
                .andExpect(status().isBadRequest());

        assertEquals(0, translationRepository.count());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void putForUnknownArtifactReturns404() throws Exception {
        mockMvc.perform(put(VI_URL, 999999)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("Ngai vang", null)))
                .andExpect(status().isNotFound());

        assertEquals(0, translationRepository.count());
    }

    // ------------------------------------------------------------------ delete

    @Test
    @WithMockUser(roles = "ADMIN")
    void deleteRemovesOnlyThatLanguageAndThen404s() throws Exception {
        saveTranslation(throne, "vi", "Ngai vang", null);
        saveTranslation(throne, "en", "Golden throne", null);

        mockMvc.perform(delete(VI_URL, throne.getArtifactId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));

        assertEquals(1, translationRepository.count());
        assertTrue(translationRepository
                .findByArtifact_ArtifactIdAndLanguage(throne.getArtifactId(), "en").isPresent());

        mockMvc.perform(delete(VI_URL, throne.getArtifactId()))
                .andExpect(status().isNotFound());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void deleteUnknownArtifactAndMalformedLanguage() throws Exception {
        mockMvc.perform(delete(VI_URL, 999999))
                .andExpect(status().isNotFound());

        mockMvc.perform(delete("/api/admin/artifacts/{id}/translations/{lang}",
                        throne.getArtifactId(), "not-a-valid-language-tag"))
                .andExpect(status().isBadRequest());
    }

    // -------------------------------------------------------------------- list

    @Test
    @WithMockUser(roles = "ADMIN")
    void listSupportsFiltersAndPagination() throws Exception {
        saveTranslation(throne, "vi", "Ngai vang", null);
        saveTranslation(throne, "en", "Golden throne", null);
        saveTranslation(urn, "vi", "Binh dong", null);

        // language filter (case-insensitive input)
        mockMvc.perform(get("/api/admin/translations").param("language", "VI"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content", hasSize(2)))
                .andExpect(jsonPath("$.data.totalElements").value(2));

        // artifact filter
        mockMvc.perform(get("/api/admin/translations")
                        .param("artifactId", throne.getArtifactId().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content", hasSize(2)))
                .andExpect(jsonPath("$.data.content[0].artifactName").value("Royal Throne"));

        // keyword matches the translated name or the original artifact name
        mockMvc.perform(get("/api/admin/translations").param("q", "binh"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content", hasSize(1)))
                .andExpect(jsonPath("$.data.content[0].name").value("Binh dong"));
        mockMvc.perform(get("/api/admin/translations").param("q", "royal"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content", hasSize(2)));

        // combined filter
        mockMvc.perform(get("/api/admin/translations")
                        .param("artifactId", throne.getArtifactId().toString())
                        .param("language", "en"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content", hasSize(1)))
                .andExpect(jsonPath("$.data.content[0].name").value("Golden throne"));

        // pagination metadata
        mockMvc.perform(get("/api/admin/translations").param("page", "0").param("size", "2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content", hasSize(2)))
                .andExpect(jsonPath("$.data.page").value(0))
                .andExpect(jsonPath("$.data.size").value(2))
                .andExpect(jsonPath("$.data.totalElements").value(3))
                .andExpect(jsonPath("$.data.totalPages").value(2));
        mockMvc.perform(get("/api/admin/translations").param("page", "1").param("size", "2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content", hasSize(1)));
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void missingModeListsArtifactsWithoutThatLanguage() throws Exception {
        saveTranslation(throne, "vi", "Ngai vang", null);

        // urn has no Vietnamese translation, throne does
        mockMvc.perform(get("/api/admin/translations")
                        .param("missing", "true").param("language", "vi"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content", hasSize(1)))
                .andExpect(jsonPath("$.data.totalElements").value(1))
                .andExpect(jsonPath("$.data.content[0].id").doesNotExist())
                .andExpect(jsonPath("$.data.content[0].artifactId").value(urn.getArtifactId()))
                .andExpect(jsonPath("$.data.content[0].artifactName").value("Bronze Urn"))
                .andExpect(jsonPath("$.data.content[0].language").value("vi"))
                .andExpect(jsonPath("$.data.content[0].name").doesNotExist());

        // nothing is translated into English yet: both artifacts are missing, ordered by name
        mockMvc.perform(get("/api/admin/translations")
                        .param("missing", "true").param("language", "en"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content", hasSize(2)))
                .andExpect(jsonPath("$.data.content[0].artifactName").value("Bronze Urn"))
                .andExpect(jsonPath("$.data.content[1].artifactName").value("Royal Throne"));

        // narrowed to a single artifact
        mockMvc.perform(get("/api/admin/translations")
                        .param("missing", "true").param("language", "en")
                        .param("artifactId", throne.getArtifactId().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content", hasSize(1)))
                .andExpect(jsonPath("$.data.content[0].artifactId").value(throne.getArtifactId()));

        // keyword narrows by artifact name
        mockMvc.perform(get("/api/admin/translations")
                        .param("missing", "true").param("language", "en").param("q", "urn"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content", hasSize(1)))
                .andExpect(jsonPath("$.data.content[0].artifactName").value("Bronze Urn"));
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void listValidationErrorsReturn400() throws Exception {
        mockMvc.perform(get("/api/admin/translations").param("page", "-1"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/admin/translations").param("size", "0"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/admin/translations").param("size", "101"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/admin/translations").param("artifactId", "0"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/admin/translations").param("artifactId", "abc"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/admin/translations").param("language", "not a tag"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/admin/translations").param("missing", "abc"))
                .andExpect(status().isBadRequest());
        // missing=true needs the language to look for
        mockMvc.perform(get("/api/admin/translations").param("missing", "true"))
                .andExpect(status().isBadRequest());
    }

    // ------------------------------------------------------------- public read

    @Test
    void defaultArtifactResponseIsUnchangedByTranslations() throws Exception {
        saveTranslation(throne, "vi", "Ngai vang", "Mo ta tieng Viet");

        String json = mockMvc.perform(get("/api/artifacts/{id}", throne.getArtifactId()))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        JsonNode data = objectMapper.readTree(json).path("data");
        assertEquals("Royal Throne", data.path("name").asText());
        assertEquals("Original throne description", data.path("description").asText());

        // Exact original field set: no new key leaks into the default response.
        Set<String> fields = new TreeSet<>();
        data.fieldNames().forEachRemaining(fields::add);
        assertEquals(Set.of("artifactId", "siteId", "siteName", "name", "description"), fields);
    }

    @Test
    void langReturnsTheTranslationWhenOneExists() throws Exception {
        saveTranslation(throne, "vi", "Ngai vang", "Mo ta tieng Viet");

        mockMvc.perform(get("/api/artifacts/{id}", throne.getArtifactId()).param("lang", "vi"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.artifactId").value(throne.getArtifactId()))
                .andExpect(jsonPath("$.data.siteName").value("Imperial Citadel"))
                .andExpect(jsonPath("$.data.name").value("Ngai vang"))
                .andExpect(jsonPath("$.data.description").value("Mo ta tieng Viet"))
                .andExpect(jsonPath("$.data.language").value("vi"));

        // case and region-style separators are normalized the same way as in the admin API
        mockMvc.perform(get("/api/artifacts/{id}", throne.getArtifactId()).param("lang", "VI"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.name").value("Ngai vang"));
    }

    @Test
    void langFallsBackToTheOriginalWhenThereIsNoTranslation() throws Exception {
        saveTranslation(throne, "vi", "Ngai vang", "Mo ta tieng Viet");

        // other language: original text, no `language` key
        String json = mockMvc.perform(get("/api/artifacts/{id}", throne.getArtifactId()).param("lang", "fr"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.name").value("Royal Throne"))
                .andExpect(jsonPath("$.data.description").value("Original throne description"))
                .andReturn().getResponse().getContentAsString();
        assertFalse(objectMapper.readTree(json).path("data").has("language"));

        // other artifact has no translation at all
        mockMvc.perform(get("/api/artifacts/{id}", urn.getArtifactId()).param("lang", "vi"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.name").value("Bronze Urn"));

        // empty lang behaves as if it were not sent
        mockMvc.perform(get("/api/artifacts/{id}", throne.getArtifactId()).param("lang", ""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.name").value("Royal Throne"));
    }

    @Test
    void translationWithoutDescriptionKeepsTheOriginalDescription() throws Exception {
        saveTranslation(throne, "vi", "Ngai vang", null);

        mockMvc.perform(get("/api/artifacts/{id}", throne.getArtifactId()).param("lang", "vi"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.name").value("Ngai vang"))
                .andExpect(jsonPath("$.data.description").value("Original throne description"));
    }

    @Test
    void langKeepsTheNotFoundAndValidationBehaviour() throws Exception {
        mockMvc.perform(get("/api/artifacts/999999").param("lang", "vi"))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/artifacts/{id}", throne.getArtifactId()).param("lang", "not a tag"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void deletingAnArtifactDeletesItsTranslations() {
        saveTranslation(throne, "vi", "Ngai vang", null);
        saveTranslation(throne, "en", "Golden throne", null);
        saveTranslation(urn, "vi", "Binh dong", null);

        artifactRepository.deleteById(throne.getArtifactId());

        List<ArtifactTranslation> remaining = translationRepository.findAll();
        assertEquals(1, remaining.size());
        assertEquals("Binh dong", remaining.get(0).getName());
    }

    // ----------------------------------------------------------------- helpers

    private JsonNode putAndRead(Integer artifactId, String language, String payload) throws Exception {
        String json = mockMvc.perform(put("/api/admin/artifacts/{id}/translations/{lang}", artifactId, language)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(json).path("data");
    }
}
