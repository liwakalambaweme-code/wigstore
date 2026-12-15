package com.wigstore.wigstore.controller;

import com.wigstore.wigstore.model.Review;
import com.wigstore.wigstore.service.ReviewService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/reviews")
public class ReviewController {

    // what the public sees
    public record ReviewResponse(Long id, String name, String text, String createdAt) {}

    // what the seller sees: also whether it is hidden and which order it belongs to
    public record ManageResponse(Long id, String name, String text, String createdAt, boolean hidden, Long orderId) {}

    public record WriteRequest(String name, String text) {}

    private final ReviewService reviewService;

    public ReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    static ReviewResponse toPublic(Review r) {
        return new ReviewResponse(r.getId(), r.getAuthorName(), r.getText(), r.getCreatedAt().toString());
    }

    private static ManageResponse toManage(Review r) {
        return new ManageResponse(r.getId(), r.getAuthorName(), r.getText(), r.getCreatedAt().toString(),
                r.isHidden(), r.getOrder().getId());
    }

    // public: every visible review, newest first
    @GetMapping
    public List<ReviewResponse> list() {
        return reviewService.visible().stream().map(ReviewController::toPublic).toList();
    }

    // logged in: may I write one?
    @GetMapping("/eligibility")
    public Map<String, Boolean> eligibility(@CurrentUserId Long userId) {
        return Map.of("canWrite", reviewService.canWriteForUser(userId));
    }

    // logged in: write one (needs a paid order without a review)
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ReviewResponse write(@CurrentUserId Long userId, @RequestBody WriteRequest r) {
        return toPublic(reviewService.createForUser(userId, r.name(), r.text()));
    }

    // seller and master (see SecurityConfig)
    @GetMapping("/manage")
    public List<ManageResponse> manage() {
        return reviewService.all().stream().map(ReviewController::toManage).toList();
    }

    @PutMapping("/{id}/hide")
    public ManageResponse hide(@PathVariable Long id) {
        return toManage(reviewService.setHidden(id, true));
    }

    @PutMapping("/{id}/show")
    public ManageResponse show(@PathVariable Long id) {
        return toManage(reviewService.setHidden(id, false));
    }
}
