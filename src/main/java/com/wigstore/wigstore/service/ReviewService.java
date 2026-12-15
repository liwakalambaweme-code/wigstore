package com.wigstore.wigstore.service;

import com.wigstore.wigstore.model.Order;
import com.wigstore.wigstore.model.OrderStatus;
import com.wigstore.wigstore.model.Review;
import com.wigstore.wigstore.repository.OrderRepository;
import com.wigstore.wigstore.repository.ReviewRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final OrderRepository orderRepository;
    private final OrderService orderService;

    public ReviewService(ReviewRepository reviewRepository, OrderRepository orderRepository,
                         OrderService orderService) {
        this.reviewRepository = reviewRepository;
        this.orderRepository = orderRepository;
        this.orderService = orderService;
    }

    // ---------- reading ----------

    public List<Review> visible() {
        return reviewRepository.findByHiddenFalseOrderByCreatedAtDesc();
    }

    public List<Review> all() {
        return reviewRepository.findAllByOrderByCreatedAtDesc();
    }

    // ---------- may this person write one? ----------

    public boolean canWriteForUser(Long userId) {
        return reviewableOrderFor(userId).isPresent();
    }

    public boolean canWriteForGuest(Long orderId, String token) {
        try {
            Order order = orderService.getGuestOrder(orderId, token);
            return isPaid(order) && !reviewState(order);
        } catch (IllegalArgumentException wrongOrderOrToken) {
            return false;
        }
    }

    // ---------- writing ----------

    @Transactional
    public Review createForUser(Long userId, String name, String text) {
        Order order = reviewableOrderFor(userId).orElseThrow(() -> new IllegalArgumentException(
                "Reviews can be written after a paid purchase, and each purchase can have one review."));
        return save(order, name, text);
    }

    @Transactional
    public Review createForGuest(Long orderId, String token, String name, String text) {
        Order order = orderService.getGuestOrder(orderId, token);
        if (!isPaid(order)) {
            throw new IllegalArgumentException("You can write a review once your payment is confirmed.");
        }
        if (reviewState(order)) {
            throw new IllegalArgumentException("You have already reviewed this purchase.");
        }
        return save(order, name, text);
    }

    // seller or master hides (or shows again) a review
    @Transactional
    public Review setHidden(Long id, boolean hidden) {
        Review review = reviewRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Review not found"));
        review.setHidden(hidden);
        return reviewRepository.save(review);
    }

    // ---------- inside ----------

    private Optional<Order> reviewableOrderFor(Long userId) {
        return orderRepository.findByCustomerIdOrderByCreatedAtDesc(userId).stream()
                .filter(this::isPaid)
                .filter(o -> !reviewState(o))
                .findFirst();
    }

    private boolean isPaid(Order order) {
        return order.getStatus() == OrderStatus.PAID
                || order.getStatus() == OrderStatus.SHIPPED
                || order.getStatus() == OrderStatus.DELIVERED;
    }

    // true if this order already has a review
    private boolean reviewState(Order order) {
        return reviewRepository.existsByOrderId(order.getId());
    }

    private Review save(Order order, String rawName, String rawText) {
        String name = rawName == null ? "" : rawName.trim().replaceAll("\\s+", " ");
        String text = rawText == null ? "" : rawText.trim();
        if (name.length() < 2) {
            throw new IllegalArgumentException("Enter your full name.");
        }
        if (name.length() > 80) {
            throw new IllegalArgumentException("Keep the name under 80 characters.");
        }
        if (text.length() < 10) {
            throw new IllegalArgumentException("Write a little more about your experience.");
        }
        if (text.length() > 600) {
            throw new IllegalArgumentException("Keep it under 600 characters.");
        }
        Review review = new Review();
        review.setOrder(order);
        review.setAuthorName(name);
        review.setText(text);
        return reviewRepository.save(review);
    }
}
