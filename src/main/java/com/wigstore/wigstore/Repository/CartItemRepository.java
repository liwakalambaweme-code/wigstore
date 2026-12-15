package com.wigstore.wigstore.repository;

import com.wigstore.wigstore.model.CartItem;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface CartItemRepository extends JpaRepository<CartItem, Long> {

    List<CartItem> findByUserId(Long userId);

    Optional<CartItem> findByUserIdAndWigId(Long userId, Long wigId);

    void deleteByWigId(Long wigId);
}
