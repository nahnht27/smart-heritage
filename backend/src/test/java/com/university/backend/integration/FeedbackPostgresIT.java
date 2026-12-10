package com.university.backend.integration;

import com.university.backend.entity.Artifact;
import com.university.backend.entity.Feedback;
import com.university.backend.entity.FeedbackStatus;
import com.university.backend.entity.HeritageSite;
import com.university.backend.repository.ArtifactRepository;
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

import java.time.Instant;
import java.util.UUID;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("postgres-test")
class FeedbackPostgresIT {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private FeedbackRepository feedbackRepository;

    @Autowired
    private ArtifactRepository artifactRepository;

    @Autowired
    private HeritageSiteRepository heritageSiteRepository;

    private Artifact artifact;

    @BeforeEach
    void setUp() {
        feedbackRepository.deleteAll();
        artifactRepository.deleteAll();
        heritageSiteRepository.deleteAll();

        HeritageSite site = new HeritageSite();
        site.setName("Hue Imperial City");
        site = heritageSiteRepository.save(site);

        Artifact a = new Artifact();
        a.setName("Nine Dynastic Urns");
        a.setHeritageSite(site);
        artifact = artifactRepository.save(a);
    }

    @Test
    void flywayV6EnforcesRatingAndStatusConstraints() {
        UUID visitorId = UUID.randomUUID();

        assertThrows(DataIntegrityViolationException.class, () ->
                jdbcTemplate.update(
                        "INSERT INTO public.feedback (artifact_id, visitor_id, rating, language, status) VALUES (?, ?, ?, ?, ?)",
                        artifact.getArtifactId(), visitorId, 0, "en", "PENDING"));

        assertThrows(DataIntegrityViolationException.class, () ->
                jdbcTemplate.update(
                        "INSERT INTO public.feedback (artifact_id, visitor_id, rating, language, status) VALUES (?, ?, ?, ?, ?)",
                        artifact.getArtifactId(), visitorId, 6, "en", "PENDING"));

        assertThrows(DataIntegrityViolationException.class, () ->
                jdbcTemplate.update(
                        "INSERT INTO public.feedback (artifact_id, visitor_id, rating, language, status) VALUES (?, ?, ?, ?, ?)",
                        artifact.getArtifactId(), visitorId, 5, "en", "REJECTED"));
    }

    @Test
    void deletingArtifactSetsFeedbackArtifactIdToNull() {
        Feedback feedback = new Feedback();
        feedback.setArtifact(artifact);
        feedback.setVisitorId(UUID.randomUUID());
        feedback.setRating(5);
        feedback.setComment("Preserved after artifact delete");
        feedback.setLanguage("vi");
        feedback.setStatus(FeedbackStatus.APPROVED);
        feedback.setCreatedAt(Instant.now());
        Feedback saved = feedbackRepository.save(feedback);

        artifactRepository.deleteById(artifact.getArtifactId());

        Feedback reloaded = feedbackRepository.findById(saved.getId()).orElseThrow();
        assertNull(reloaded.getArtifact());
        assertEquals("Preserved after artifact delete", reloaded.getComment());
    }

    @Test
    @WithMockUser(username = "admin", roles = "ADMIN")
    void adminModerationWorkflowWorksAgainstPostgres() throws Exception {
        Feedback pending = new Feedback();
        pending.setArtifact(artifact);
        pending.setVisitorId(UUID.randomUUID());
        pending.setRating(4);
        pending.setComment("Very informative");
        pending.setLanguage("en");
        pending.setStatus(FeedbackStatus.PENDING);
        pending.setCreatedAt(Instant.now());
        pending = feedbackRepository.save(pending);

        mockMvc.perform(get("/api/admin/feedback")
                        .param("status", "PENDING")
                        .param("artifactId", artifact.getArtifactId().toString())
                        .param("rating", "4"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content", hasSize(1)))
                .andExpect(jsonPath("$.data.content[0].id").value(pending.getId()));

        mockMvc.perform(patch("/api/admin/feedback/{id}/status", pending.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"APPROVED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("APPROVED"))
                .andExpect(jsonPath("$.data.moderatedBy").value("admin"));

        mockMvc.perform(delete("/api/admin/feedback/{id}", pending.getId()))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/admin/feedback/{id}", pending.getId()))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.data").value(nullValue()));
    }
}
