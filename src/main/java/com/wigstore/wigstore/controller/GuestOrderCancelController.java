package com.wigstore.wigstore.controller;

import com.wigstore.wigstore.dto.ApiDtos.OrderResponse;
import com.wigstore.wigstore.dto.ApiMapper;
import com.wigstore.wigstore.service.OrderService;
import org.springframework.web.bind.annotation.*;

// A guest has no account, so they prove the order is theirs with the secret token from checkout.
// (/api/guest/** is open to everyone in SecurityConfig, the token is the lock.)
@RestController
public class GuestOrderCancelController {

    private final OrderService orderService;
    private final ApiMapper mapper;

    public GuestOrderCancelController(OrderService orderService, ApiMapper mapper) {
        this.orderService = orderService;
        this.mapper = mapper;
    }

    @PutMapping("/api/guest/orders/{id}/cancel")
    public OrderResponse cancel(@PathVariable Long id, @RequestParam String token) {
        return mapper.toOrder(orderService.cancelGuestOrder(id, token));
    }
}
