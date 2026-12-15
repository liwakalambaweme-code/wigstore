package com.wigstore.wigstore.repository;

import com.wigstore.wigstore.model.Review;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ReviewRepository extends JpaRepository<Review, Long> {

    List<Review> findByHiddenFalseOrderByCreatedAtDesc();

    List<Review> findAllByOrderByCreatedAtDesc();

    boolean existsByOrderId(Long orderId);
}
