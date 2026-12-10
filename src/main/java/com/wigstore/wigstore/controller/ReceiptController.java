package com.wigstore.wigstore.controller;

import com.wigstore.wigstore.dto.ApiDtos.*;
import com.wigstore.wigstore.dto.ApiMapper;
import com.wigstore.wigstore.service.ReceiptService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
public class ReceiptController {

    private final ReceiptService receiptService;
    private final ApiMapper mapper;

    public ReceiptController(ReceiptService receiptService, ApiMapper mapper) {
        this.receiptService = receiptService;
        this.mapper = mapper;
    }

    // the logged-in customer's own receipts, newest first
    @GetMapping("/api/receipts")
    public List<ReceiptResponse> mine(@CurrentUserId Long userId) {
        return receiptService.getForCustomer(userId).stream().map(mapper::toReceipt).toList();
    }

    // the receipt for one of the customer's orders
    @GetMapping("/api/orders/{orderId}/receipt")
    public ReceiptResponse forOrder(@CurrentUserId Long userId, @PathVariable Long orderId) {
        return mapper.toReceipt(receiptService.getForCustomerOrder(orderId, userId));
    }

    // seller and admin: every receipt (the role rule is in SecurityConfig)
    @GetMapping("/api/receipts/manage")
    public List<ReceiptResponse> all() {
        return receiptService.getAll().stream().map(mapper::toReceipt).toList();
    }
}
