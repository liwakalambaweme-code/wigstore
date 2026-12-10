package com.wigstore.wigstore.service;

import com.wigstore.wigstore.model.*;
import com.wigstore.wigstore.repository.ReceiptRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ReceiptService {

    private final ReceiptRepository receiptRepository;
    private final OrderService orderService;

    public ReceiptService(ReceiptRepository receiptRepository, OrderService orderService) {
        this.receiptRepository = receiptRepository;
        this.orderService = orderService;
    }

    // called when a payment completes. Asking twice returns the same receipt, never a second one.
    @Transactional
    public Receipt issueFor(Payment payment) {
        return receiptRepository.findByPaymentId(payment.getId()).orElseGet(() -> create(payment));
    }

    public Receipt getForPayment(Payment payment) {
        return receiptRepository.findByPaymentId(payment.getId())
                .orElseThrow(() -> new IllegalArgumentException("Receipt not found"));
    }

    // a customer's receipt for one of their own orders (the order check throws if it isn't theirs)
    public Receipt getForCustomerOrder(Long orderId, Long userId) {
        Order order = orderService.getOrderForCustomer(orderId, userId);
        return findForOrder(order);
    }

    // a guest proves it is their order with the secret token
    public Receipt getForGuestOrder(Long orderId, String token) {
        Order order = orderService.getGuestOrder(orderId, token);
        return findForOrder(order);
    }

    public List<Receipt> getForCustomer(Long userId) {
        return receiptRepository.findByCustomerIdOrderByIssuedAtDesc(userId);
    }

    // seller and admin
    public List<Receipt> getAll() {
        return receiptRepository.findAllByOrderByIssuedAtDesc();
    }

    private Receipt findForOrder(Order order) {
        return receiptRepository.findByOrderId(order.getId())
                .orElseThrow(() -> new IllegalArgumentException("Receipt not found"));
    }

    private Receipt create(Payment payment) {
        Order order = payment.getOrder();

        Receipt receipt = new Receipt();
        receipt.setPayment(payment);
        receipt.setOrder(order);
        receipt.setCustomer(order.getCustomer());
        receipt.setCustomerName(order.contactName());
        receipt.setCustomerEmail(order.contactEmail());
        receipt.setCustomerPhone(order.contactPhone());
        receipt.setPaymentMethod(payment.getMethod());
        receipt.setTransactionReference(payment.getTransactionReference());
        receipt.setTotalUsd(payment.getAmountUsd());
        receipt.setCurrencyPaid(payment.getCurrencyPaid());
        receipt.setAmountPaid(payment.getAmountPaid());
        receipt.setExchangeRateUsed(payment.getExchangeRateUsed());

        for (OrderItem item : order.getItems()) {
            ReceiptLine line = new ReceiptLine();
            line.setReceipt(receipt);
            line.setWigName(item.getWig().getName());
            line.setQuantity(item.getQuantity());
            line.setUnitPriceUsd(item.getUnitPriceUsd());
            receipt.getLines().add(line);
        }

        receipt = receiptRepository.save(receipt);          // the database gives it an id...
        receipt.setReceiptNumber(numberFor(receipt));       // ...which the number is built from
        return receiptRepository.save(receipt);
    }

    // LA-2026-000123: year, then the id padded to six digits, so numbers never repeat
    private String numberFor(Receipt receipt) {
        return String.format("LA-%d-%06d", receipt.getIssuedAt().getYear(), receipt.getId());
    }
}
