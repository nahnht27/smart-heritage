package com.university.backend.controller;

import com.university.backend.entity.Artifact;
import com.university.backend.entity.Feedback;
import com.university.backend.entity.FeedbackStatus;
import com.university.backend.entity.HeritageSite;
import com.university.backend.repository.ArtifactRepository;
import com.university.backend.repository.FeedbackRepository;
import com.university.backend.repository.HeritageSiteRepository;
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

import java.time.Instant;
import java.util.UUID;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.notNullValue;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class FeedbackControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private FeedbackRepository feedbackRepository;

    @Autowired
    private ArtifactRepository artifactRepository;

    @Autowired
    private HeritageSiteRepository heritageSiteRepository;

    private Artifact artifactOne;
    private Artifact artifactTwo;

    @BeforeEach
    void setUp() {
        feedbackRepository.deleteAll();
        artifactRepository.deleteAll();
        heritageSiteRepository.deleteAll();

        HeritageSite site = new HeritageSite();
        site.setName("Imperial Citadel");
        site = heritageSiteRepository.save(site);

        Artifact a1 = new Artifact();
        a1.setName("Royal Throne");
        a1.setHeritageSite(site);
        artifactOne = artifactRepository.save(a1);

        Artifact a2 = new Artifact();
        a2.setName("Bronze Urn");
        a2.setHeritageSite(site);
        artifactTwo = artifactRepository.save(a2);
    }

    @AfterEach
    void tearDown() {
        feedbackRepository.deleteAll();
        artifactRepository.deleteAll();
        heritageSiteRepository.deleteAll();
    }

    private Feedback saveFeedback(Artifact artifact, int rating, FeedbackStatus status, String comment, Instant createdAt) {
        Feedback f = new Feedback();
        f.setArtifact(artifact);
        f.setVisitorId(UUID.randomUUID());
        f.setRating(rating);
        f.setComment(comment);
        f.setLanguage("en");
        f.setStatus(status);
        f.setCreatedAt(createdAt);
        return feedbackRepository.save(f);
    }

    @Test
    void unauthenticatedRequestsReturn401() throws Exception {
        mockMvc.perform(get("/api/admin/feedback"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(patch("/api/admin/feedback/1/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"APPROVED\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(roles = "VISITOR")
    void visitorRoleReturns403() throws Exception {
        mockMvc.perform(get("/api/admin/feedback"))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/admin/feedback/1"))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "admin", roles = "ADMIN")
    void adminGetFeedbackSupportsFiltersAndPagination() throws Exception {
        saveFeedback(artifactOne, 5, FeedbackStatus.PENDING, "Excellent", Instant.parse("2026-12-01T10:00:00Z"));
        saveFeedback(artifactOne, 5, FeedbackStatus.APPROVED, "Loved it", Instant.parse("2026-12-02T10:00:00Z"));
        saveFeedback(artifactTwo, 2, FeedbackStatus.PENDING, "Too dark", Instant.parse("2026-12-03T10:00:00Z"));
        saveFeedback(artifactOne, 5, FeedbackStatus.PENDING, "Must see", Instant.parse("2026-12-04T10:00:00Z"));

        mockMvc.perform(get("/api/admin/feedback")
                        .param("status", "PENDING")
                        .param("artifactId", artifactOne.getArtifactId().toString())
                        .param("rating", "5")
                        .param("page", "0")
                        .param("size", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.content", hasSize(1)))
                .andExpect(jsonPath("$.data.page").value(0))
                .andExpect(jsonPath("$.data.size").value(1))
                .andExpect(jsonPath("$.data.totalElements").value(2))
                .andExpect(jsonPath("$.data.totalPages").value(2))
                .andExpect(jsonPath("$.data.content[0].comment").value("Must see"));
    }

    @Test
    @WithMockUser(username = "admin", roles = "ADMIN")
    void adminGetByIdAndNotFound() throws Exception {
        Feedback saved = saveFeedback(artifactOne, 4, FeedbackStatus.PENDING, "Nice", Instant.now());

        mockMvc.perform(get("/api/admin/feedback/{id}", saved.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value(saved.getId()))
                .andExpect(jsonPath("$.data.artifactId").value(artifactOne.getArtifactId()))
                .andExpect(jsonPath("$.data.rating").value(4));

        mockMvc.perform(get("/api/admin/feedback/999999"))
                .andExpect(status().isNotFound());
    }

    @Test
    @WithMockUser(username = "admin", roles = "ADMIN")
    void adminValidationErrorsReturn400() throws Exception {
        mockMvc.perform(get("/api/admin/feedback").param("rating", "6"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(get("/api/admin/feedback").param("page", "-1"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(get("/api/admin/feedback").param("status", "INVALID_STATUS"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(patch("/api/admin/feedback/1/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    @WithMockUser(username = "moderator1", roles = "ADMIN")
    void adminCanModerateAndDeleteFeedback() throws Exception {
        Feedback saved = saveFeedback(artifactOne, 3, FeedbackStatus.PENDING, "Okay", Instant.now());

        mockMvc.perform(patch("/api/admin/feedback/{id}/status", saved.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"HIDDEN\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("HIDDEN"))
                .andExpect(jsonPath("$.data.moderatedBy").value("moderator1"))
                .andExpect(jsonPath("$.data.moderatedAt").value(notNullValue()));

        mockMvc.perform(delete("/api/admin/feedback/{id}", saved.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));

        assertFalse(feedbackRepository.existsById(saved.getId()));

        mockMvc.perform(delete("/api/admin/feedback/{id}", saved.getId()))
                .andExpect(status().isNotFound());
    }
}
