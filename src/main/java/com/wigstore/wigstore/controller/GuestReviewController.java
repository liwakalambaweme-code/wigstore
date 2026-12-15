package com.wigstore.wigstore.controller;

import com.wigstore.wigstore.service.ReviewService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

// reviews for visitors without an account: they prove it was their purchase with the order's secret token
@RestController
@RequestMapping("/api/guest/reviews")
public class GuestReviewController {

    public record GuestWriteRequest(Long orderId, String token, String name, String text) {}

    private final ReviewService reviewService;

    public GuestReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    @GetMapping("/eligibility")
    public Map<String, Boolean> eligibility(@RequestParam Long orderId, @RequestParam String token) {
        return Map.of("canWrite", reviewService.canWriteForGuest(orderId, token));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ReviewController.ReviewResponse write(@RequestBody GuestWriteRequest r) {
        return ReviewController.toPublic(
                reviewService.createForGuest(r.orderId(), r.token(), r.name(), r.text()));
    }
}
