package com.university.backend.service;

import com.university.backend.dto.FeedbackResponse;
import com.university.backend.dto.PageResponse;
import com.university.backend.entity.Artifact;
import com.university.backend.entity.Feedback;
import com.university.backend.entity.FeedbackStatus;
import com.university.backend.exception.BadRequestException;
import com.university.backend.exception.ResourceNotFoundException;
import com.university.backend.repository.FeedbackRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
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
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class FeedbackServiceTest {

    @Mock
    private FeedbackRepository feedbackRepository;

    @InjectMocks
    private FeedbackService feedbackService;

    private Feedback buildFeedback(Integer id, FeedbackStatus status, int rating) {
        Artifact artifact = new Artifact();
        artifact.setArtifactId(10);
        artifact.setName("Imperial Throne");

        Feedback feedback = new Feedback();
        feedback.setId(id);
        feedback.setArtifact(artifact);
        feedback.setVisitorId(UUID.fromString("11111111-1111-4111-8111-111111111111"));
        feedback.setRating(rating);
        feedback.setComment("Great exhibit");
        feedback.setLanguage("en");
        feedback.setStatus(status);
        feedback.setCreatedAt(Instant.parse("2026-12-01T10:00:00Z"));
        return feedback;
    }

    @Test
    @SuppressWarnings("unchecked")
    void getFeedbackPageReturnsPagedResponses() {
        Feedback feedback = buildFeedback(1, FeedbackStatus.PENDING, 5);
        Page<Feedback> page = new PageImpl<>(List.of(feedback));
        when(feedbackRepository.findAll(any(Specification.class), any(Pageable.class)))
                .thenReturn(page);

        PageResponse<FeedbackResponse> result =
                feedbackService.getFeedbackPage(FeedbackStatus.PENDING, 10, 5, 0, 10);

        assertEquals(1, result.content().size());
        assertEquals(1, result.totalElements());
        assertEquals(10, result.content().get(0).artifactId());
        assertEquals("Imperial Throne", result.content().get(0).artifactName());
        assertEquals(FeedbackStatus.PENDING, result.content().get(0).status());
    }

    @Test
    void getFeedbackPageRejectsInvalidPaginationAndFilters() {
        assertThrows(BadRequestException.class,
                () -> feedbackService.getFeedbackPage(null, null, null, -1, 10));
        assertThrows(BadRequestException.class,
                () -> feedbackService.getFeedbackPage(null, null, null, 0, 0));
        assertThrows(BadRequestException.class,
                () -> feedbackService.getFeedbackPage(null, null, null, 0, 101));
        assertThrows(BadRequestException.class,
                () -> feedbackService.getFeedbackPage(null, 0, null, 0, 10));
        assertThrows(BadRequestException.class,
                () -> feedbackService.getFeedbackPage(null, null, 0, 0, 10));
        assertThrows(BadRequestException.class,
                () -> feedbackService.getFeedbackPage(null, null, 6, 0, 10));
    }

    @Test
    void getFeedbackByIdThrowsWhenNotFound() {
        when(feedbackRepository.findById(99)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class,
                () -> feedbackService.getFeedbackById(99));
    }

    @Test
    void updateFeedbackStatusSetsModerationFields() {
        Feedback feedback = buildFeedback(5, FeedbackStatus.PENDING, 4);
        when(feedbackRepository.findById(5)).thenReturn(Optional.of(feedback));
        when(feedbackRepository.save(any(Feedback.class))).thenAnswer(inv -> inv.getArgument(0));

        FeedbackResponse updated =
                feedbackService.updateFeedbackStatus(5, FeedbackStatus.APPROVED, "admin-user");

        assertEquals(FeedbackStatus.APPROVED, updated.status());
        assertEquals("admin-user", updated.moderatedBy());
        assertNotNull(updated.moderatedAt());
        verify(feedbackRepository).save(feedback);
    }

    @Test
    void updateFeedbackStatusRejectsNullStatus() {
        assertThrows(BadRequestException.class,
                () -> feedbackService.updateFeedbackStatus(1, null, "admin-user"));
    }

    @Test
    void deleteFeedbackDeletesExistingRecordAndThrowsWhenMissing() {
        Feedback feedback = buildFeedback(7, FeedbackStatus.HIDDEN, 2);
        when(feedbackRepository.findById(7)).thenReturn(Optional.of(feedback));
        when(feedbackRepository.findById(88)).thenReturn(Optional.empty());

        feedbackService.deleteFeedback(7);
        verify(feedbackRepository).delete(feedback);

        assertThrows(ResourceNotFoundException.class,
                () -> feedbackService.deleteFeedback(88));
    }
}
