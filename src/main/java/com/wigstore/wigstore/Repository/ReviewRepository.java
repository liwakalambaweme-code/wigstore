package com.wigstore.wigstore.repository;

import com.wigstore.wigstore.model.Review;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ReviewRepository extends JpaRepository<Review, Long> {

    List<Review> findByHiddenFalseOrderByCreatedAtDesc();

    List<Review> findAllByOrderByCreatedAtDesc();

    boolean existsByOrderId(Long orderId);

    // every review written for this customer's orders (used when an account is wiped)
    List<Review> findByOrderCustomerId(Long customerId);
}
