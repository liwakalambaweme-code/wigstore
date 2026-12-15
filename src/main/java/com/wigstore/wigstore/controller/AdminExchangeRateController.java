package com.wigstore.wigstore.controller;

import com.wigstore.wigstore.service.ExchangeRateService;
import com.wigstore.wigstore.service.ExchangeRateService.Status;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

// master console only: everything under /api/admin/** needs the ADMIN role (SecurityConfig)
@RestController
@RequestMapping("/api/admin/exchange-rate")
public class AdminExchangeRateController {

    private final ExchangeRateService rateService;

    public AdminExchangeRateController(ExchangeRateService rateService) {
        this.rateService = rateService;
    }

    // the rate, where it came from, whether the bank is working, and whether typing one by hand is allowed
    @GetMapping
    public Status status(@RequestParam(defaultValue = "false") boolean retry) {
        return rateService.status(retry);
    }
}
