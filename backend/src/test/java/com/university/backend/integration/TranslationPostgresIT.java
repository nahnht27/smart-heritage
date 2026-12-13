package com.university.backend.integration;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.university.backend.entity.Artifact;
import com.university.backend.entity.ArtifactTranslation;
import com.university.backend.entity.HeritageSite;
import com.university.backend.repository.ArtifactRepository;
import com.university.backend.repository.ArtifactTranslationRepository;
import com.university.backend.repository.FeedbackRepository;
import com.university.backend.repository.HeritageSiteRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.hamcrest.Matchers.hasSize;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("postgres-test")
class TranslationPostgresIT {

    private static final String INSERT_TRANSLATION =
            "INSERT INTO public.artifact_translation (artifact_id, language, name) VALUES (?, ?, ?)";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private ArtifactTranslationRepository translationRepository;

    @Autowired
    private FeedbackRepository feedbackRepository;

    @Autowired
    private ArtifactRepository artifactRepository;

    @Autowired
    private HeritageSiteRepository heritageSiteRepository;

    private Artifact artifact;
    private Artifact otherArtifact;
    private Artifact thirdArtifact;

    @BeforeEach
    void setUp() {
        translationRepository.deleteAll();
        feedbackRepository.deleteAll();
        artifactRepository.deleteAll();
        heritageSiteRepository.deleteAll();

        HeritageSite site = new HeritageSite();
        site.setName("Hue Imperial City");
        site = heritageSiteRepository.save(site);

        artifact = saveArtifact(site, "Nine Dynastic Urns", "Original description");
        otherArtifact = saveArtifact(site, "Bronze Drum", "Original drum description");
        thirdArtifact = saveArtifact(site, "Stone Dragon", null);
    }

    private Artifact saveArtifact(HeritageSite site, String name, String description) {
        Artifact a = new Artifact();
        a.setName(name);
        a.setDescription(description);
        a.setHeritageSite(site);
        return artifactRepository.save(a);
    }

    private static String body(String name, String description) {
        String descriptionJson = description == null ? "null" : "\"" + description + "\"";
        return "{\"name\":\"" + name + "\",\"description\":" + descriptionJson + "}";
    }

    // ------------------------------------------------------- Flyway V7 schema

    @Test
    void flywayV7EnforcesLanguageNameAndUniquenessConstraints() {
        int artifactId = artifact.getArtifactId();

        jdbcTemplate.update(INSERT_TRANSLATION, artifactId, "vi", "Cuu Dinh");
        jdbcTemplate.update(INSERT_TRANSLATION, artifactId, "zh-cn", "Jiuding");

        // UNIQUE (artifact_id, language)
        assertThrows(DataIntegrityViolationException.class,
                () -> jdbcTemplate.update(INSERT_TRANSLATION, artifactId, "vi", "Duplicate"));
        // language must be a lower-case tag
        assertThrows(DataIntegrityViolationException.class,
                () -> jdbcTemplate.update(INSERT_TRANSLATION, artifactId, "EN", "Upper case"));
        assertThrows(DataIntegrityViolationException.class,
                () -> jdbcTemplate.update(INSERT_TRANSLATION, artifactId, "e", "Too short"));
        assertThrows(DataIntegrityViolationException.class,
                () -> jdbcTemplate.update(INSERT_TRANSLATION, artifactId, "en us", "Space"));
        // blank name
        assertThrows(DataIntegrityViolationException.class,
                () -> jdbcTemplate.update(INSERT_TRANSLATION, artifactId, "en", "   "));
        // FK to artifact
        assertThrows(DataIntegrityViolationException.class,
                () -> jdbcTemplate.update(INSERT_TRANSLATION, 999_999, "en", "Orphan"));

        assertEquals(2, translationRepository.count());
    }

    @Test
    void deletingArtifactCascadesToItsTranslations() {
        jdbcTemplate.update(INSERT_TRANSLATION, artifact.getArtifactId(), "vi", "Cuu Dinh");
        jdbcTemplate.update(INSERT_TRANSLATION, artifact.getArtifactId(), "en", "Nine Urns");
        jdbcTemplate.update(INSERT_TRANSLATION, otherArtifact.getArtifactId(), "vi", "Trong dong");

        artifactRepository.deleteById(artifact.getArtifactId());

        List<ArtifactTranslation> remaining = translationRepository.findAll();
        assertEquals(1, remaining.size());
        assertEquals("Trong dong", remaining.get(0).getName());
    }

    // ------------------------------------------------------- admin workflow

    @Test
    @WithMockUser(username = "admin", roles = "ADMIN")
    void adminUpsertListMissingAndDeleteWorkAgainstPostgres() throws Exception {
        String url = "/api/admin/artifacts/{id}/translations/{lang}";

        // create
        JsonNode created = readData(mockMvc.perform(put(url, artifact.getArtifactId(), "vi")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("Cuu Dinh", "Mo ta"))));
        assertEquals("vi", created.path("language").asText());

        // idempotent repeat: same row, nothing changed
        JsonNode repeated = readData(mockMvc.perform(put(url, artifact.getArtifactId(), "vi")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("Cuu Dinh", "Mo ta"))));
        assertEquals(created.path("id").asInt(), repeated.path("id").asInt());
        assertEquals(created.path("updatedAt").asText(), repeated.path("updatedAt").asText());
        assertEquals(1, translationRepository.count());

        // a second artifact translated in vi, and the first one also in en
        mockMvc.perform(put(url, otherArtifact.getArtifactId(), "vi")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("Trong dong", null)))
                .andExpect(status().isOk());
        mockMvc.perform(put(url, artifact.getArtifactId(), "en")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("Nine Urns", null)))
                .andExpect(status().isOk());

        // list with filters and paging
        mockMvc.perform(get("/api/admin/translations").param("language", "vi"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content", hasSize(2)))
                .andExpect(jsonPath("$.data.totalElements").value(2));
        mockMvc.perform(get("/api/admin/translations")
                        .param("artifactId", artifact.getArtifactId().toString())
                        .param("page", "0").param("size", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content", hasSize(1)))
                .andExpect(jsonPath("$.data.totalElements").value(2))
                .andExpect(jsonPath("$.data.totalPages").value(2));
        mockMvc.perform(get("/api/admin/translations").param("q", "drum"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content", hasSize(1)))
                .andExpect(jsonPath("$.data.content[0].name").value("Trong dong"));

        // "missing translation" view: NOT EXISTS subquery + count query on PostgreSQL
        mockMvc.perform(get("/api/admin/translations")
                        .param("missing", "true").param("language", "vi"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content", hasSize(1)))
                .andExpect(jsonPath("$.data.totalElements").value(1))
                .andExpect(jsonPath("$.data.content[0].artifactId").value(thirdArtifact.getArtifactId()));
        mockMvc.perform(get("/api/admin/translations")
                        .param("missing", "true").param("language", "en")
                        .param("page", "0").param("size", "2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content", hasSize(2)))
                .andExpect(jsonPath("$.data.totalElements").value(2))
                .andExpect(jsonPath("$.data.totalPages").value(1))
                .andExpect(jsonPath("$.data.content[0].artifactName").value("Bronze Drum"))
                .andExpect(jsonPath("$.data.content[1].artifactName").value("Stone Dragon"));

        // delete one language, then it is missing again
        mockMvc.perform(delete(url, artifact.getArtifactId(), "en"))
                .andExpect(status().isOk());
        mockMvc.perform(delete(url, artifact.getArtifactId(), "en"))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/admin/translations")
                        .param("missing", "true").param("language", "en")
                        .param("artifactId", artifact.getArtifactId().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content", hasSize(1)));
    }

    // ----------------------------------------------------------- public read

    @Test
    void publicArtifactReturnsTranslationWithFallbackToOriginal() throws Exception {
        jdbcTemplate.update(
                "INSERT INTO public.artifact_translation (artifact_id, language, name, description) VALUES (?, ?, ?, ?)",
                artifact.getArtifactId(), "vi", "Cuu Dinh", "Mo ta tieng Viet");

        String defaultJson = mockMvc.perform(get("/api/artifacts/{id}", artifact.getArtifactId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.name").value("Nine Dynastic Urns"))
                .andExpect(jsonPath("$.data.description").value("Original description"))
                .andReturn().getResponse().getContentAsString();
        assertFalse(objectMapper.readTree(defaultJson).path("data").has("language"));

        mockMvc.perform(get("/api/artifacts/{id}", artifact.getArtifactId()).param("lang", "vi"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.name").value("Cuu Dinh"))
                .andExpect(jsonPath("$.data.description").value("Mo ta tieng Viet"))
                .andExpect(jsonPath("$.data.language").value("vi"));

        // no English translation -> original-language content
        mockMvc.perform(get("/api/artifacts/{id}", artifact.getArtifactId()).param("lang", "en"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.name").value("Nine Dynastic Urns"))
                .andExpect(jsonPath("$.data.description").value("Original description"));
    }

    // ------------------------------------------------------------ concurrency

    @Test
    void concurrentFirstTimeUpsertsNeverCreateDuplicatesOrServerErrors() throws Exception {
        int rounds = 8;
        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            for (int round = 0; round < rounds; round++) {
                String language = "x" + (char) ('a' + round); // xa, xb, ...
                CountDownLatch start = new CountDownLatch(1);
                List<Future<Integer>> results = new ArrayList<>();

                for (int worker = 0; worker < 2; worker++) {
                    String name = "Concurrent " + worker;
                    results.add(pool.submit(() -> {
                        start.await();
                        return mockMvc.perform(put(
                                        "/api/admin/artifacts/{id}/translations/{lang}",
                                        artifact.getArtifactId(), language)
                                        .with(user("admin").roles("ADMIN"))
                                        .contentType(MediaType.APPLICATION_JSON)
                                        .content(body(name, null)))
                                .andReturn().getResponse().getStatus();
                    }));
                }

                start.countDown();
                for (Future<Integer> result : results) {
                    int status = result.get(30, TimeUnit.SECONDS);
                    // 200 = saved; 409 = lost the insert race and is told to retry. Never 500.
                    assertTrue(status == 200 || status == 409,
                            "unexpected status " + status + " for language " + language);
                }

                Integer rows = jdbcTemplate.queryForObject(
                        "SELECT count(*) FROM public.artifact_translation WHERE artifact_id = ? AND language = ?",
                        Integer.class, artifact.getArtifactId(), language);
                assertEquals(1, rows, "exactly one row per (artifact, language)");
            }
        } finally {
            pool.shutdownNow();
        }
    }

    // ----------------------------------------------------------------- helpers

    private JsonNode readData(org.springframework.test.web.servlet.ResultActions actions) throws Exception {
        String json = actions
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(json).path("data");
    }
}
