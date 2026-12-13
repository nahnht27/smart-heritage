package com.university.backend.controller;

import com.university.backend.dto.ApiResponse;
import com.university.backend.dto.FeedbackResponse;
import com.university.backend.dto.PageResponse;
import com.university.backend.dto.UpdateFeedbackStatusRequest;
import com.university.backend.entity.FeedbackStatus;
import com.university.backend.service.FeedbackService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/feedback")
@PreAuthorize("hasRole('ADMIN')")
public class AdminFeedbackController {

    private final FeedbackService feedbackService;

    public AdminFeedbackController(FeedbackService feedbackService) {
        this.feedbackService = feedbackService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<FeedbackResponse>>> getAllFeedback(
            @RequestParam(required = false) FeedbackStatus status,
            @RequestParam(required = false) Integer artifactId,
            @RequestParam(required = false) Integer rating,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(ApiResponse.success(
                "Feedback retrieved successfully",
                feedbackService.getFeedbackPage(status, artifactId, rating, page, size)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<FeedbackResponse>> getFeedbackById(@PathVariable Integer id) {
        return ResponseEntity.ok(ApiResponse.success(
                "Feedback retrieved successfully",
                feedbackService.getFeedbackById(id)));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<FeedbackResponse>> updateFeedbackStatus(
            @PathVariable Integer id,
            @Valid @RequestBody UpdateFeedbackStatusRequest request,
            Authentication authentication) {
        String moderatedBy = authentication != null ? authentication.getName() : null;
        return ResponseEntity.ok(ApiResponse.success(
                "Feedback status updated successfully",
                feedbackService.updateFeedbackStatus(id, request.status(), moderatedBy)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteFeedback(@PathVariable Integer id) {
        feedbackService.deleteFeedback(id);
        return ResponseEntity.ok(ApiResponse.success("Feedback deleted successfully", null));
    }
}
