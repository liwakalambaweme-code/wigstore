package com.wigstore.wigstore.controller;

import com.wigstore.wigstore.dto.ApiDtos.RateRequest;
import com.wigstore.wigstore.service.ExchangeRateService;
import com.wigstore.wigstore.service.ExchangeRateService.Snapshot;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/exchange-rate")
public class ExchangeRateController {

    private final ExchangeRateService rateService;

    public ExchangeRateController(ExchangeRateService rateService) {
        this.rateService = rateService;
    }

    // public: the shop reads this when it opens, every 15 minutes, and (fresh=true) on the payment page
    @GetMapping
    public Map<String, Object> current(@RequestParam(defaultValue = "false") boolean fresh) {
        return toJson(rateService.current(fresh));
    }

    // master only (see SecurityConfig). Refused unless the automatic rate is failing.
    @PutMapping
    public Map<String, Object> setByHand(@RequestBody RateRequest r) {
        return toJson(rateService.setManualRate(r.usdToZmw()));
    }

    private Map<String, Object> toJson(Snapshot s) {
        return Map.of("usdToZmw", s.rate(), "source", s.source(), "fetchedAt", s.fetchedAt().toString());
    }
}
