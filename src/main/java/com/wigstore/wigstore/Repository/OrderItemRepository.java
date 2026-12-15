package com.wigstore.wigstore.repository;

import com.wigstore.wigstore.model.OrderItem;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {

    // has anyone ever ordered this wig?
    boolean existsByWigId(Long wigId);
}
