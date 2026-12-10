package com.university.backend.service;

import com.university.backend.dto.FeedbackResponse;
import com.university.backend.dto.PageResponse;
import com.university.backend.entity.Feedback;
import com.university.backend.entity.FeedbackStatus;
import com.university.backend.exception.BadRequestException;
import com.university.backend.exception.ResourceNotFoundException;
import com.university.backend.repository.FeedbackRepository;
import com.university.backend.specification.FeedbackSpecification;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

@Service
public class FeedbackService {

    private static final int MAX_PAGE_SIZE = 100;

    private final FeedbackRepository feedbackRepository;

    public FeedbackService(FeedbackRepository feedbackRepository) {
        this.feedbackRepository = feedbackRepository;
    }

    @Transactional(readOnly = true)
    public PageResponse<FeedbackResponse> getFeedbackPage(
            FeedbackStatus status,
            Integer artifactId,
            Integer rating,
            int page,
            int size) {
        validatePagination(page, size);
        validateFilters(artifactId, rating);

        Pageable pageable = PageRequest.of(
                page,
                size,
                Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id"))
        );

        Page<FeedbackResponse> result = feedbackRepository
                .findAll(FeedbackSpecification.filter(status, artifactId, rating), pageable)
                .map(FeedbackResponse::from);

        return PageResponse.from(result);
    }

    @Transactional(readOnly = true)
    public FeedbackResponse getFeedbackById(Integer id) {
        return FeedbackResponse.from(findFeedbackOrThrow(id));
    }

    @Transactional
    public FeedbackResponse updateFeedbackStatus(Integer id, FeedbackStatus status, String moderatedBy) {
        if (status == null) {
            throw new BadRequestException("status must not be null");
        }

        Feedback feedback = findFeedbackOrThrow(id);
        feedback.setStatus(status);
        feedback.setModeratedAt(Instant.now());
        feedback.setModeratedBy(moderatedBy);

        Feedback saved = feedbackRepository.save(feedback);
        return FeedbackResponse.from(saved);
    }

    @Transactional
    public void deleteFeedback(Integer id) {
        Feedback feedback = findFeedbackOrThrow(id);
        feedbackRepository.delete(feedback);
    }

    private Feedback findFeedbackOrThrow(Integer id) {
        return feedbackRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Feedback not found with ID: " + id));
    }

    private void validatePagination(int page, int size) {
        if (page < 0) {
            throw new BadRequestException("page must be greater than or equal to 0");
        }
        if (size < 1 || size > MAX_PAGE_SIZE) {
            throw new BadRequestException("size must be between 1 and " + MAX_PAGE_SIZE);
        }
    }

    private void validateFilters(Integer artifactId, Integer rating) {
        if (artifactId != null && artifactId <= 0) {
            throw new BadRequestException("artifactId must be a positive integer");
        }
        if (rating != null && (rating < 1 || rating > 5)) {
            throw new BadRequestException("rating must be between 1 and 5");
        }
    }
}
