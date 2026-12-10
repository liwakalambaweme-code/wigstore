package com.wigstore.wigstore.repository;

import com.wigstore.wigstore.model.Receipt;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ReceiptRepository extends JpaRepository<Receipt, Long> {

    Optional<Receipt> findByPaymentId(Long paymentId);

    Optional<Receipt> findByOrderId(Long orderId);

    List<Receipt> findByCustomerIdOrderByIssuedAtDesc(Long customerId);

    List<Receipt> findAllByOrderByIssuedAtDesc();
}
