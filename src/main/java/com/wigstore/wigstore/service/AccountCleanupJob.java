package com.wigstore.wigstore.service;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

// Runs by itself: one minute after the backend starts, then once an hour.
@Component
public class AccountCleanupJob {

    private final AccountDeletionService accountDeletionService;

    public AccountCleanupJob(AccountDeletionService accountDeletionService) {
        this.accountDeletionService = accountDeletionService;
    }

    @Scheduled(initialDelay = 60_000, fixedDelay = 3_600_000)
    public void run() {
        int wiped = accountDeletionService.wipeDueAccounts();
        if (wiped > 0) {
            System.out.println("Wiped " + wiped + " account(s) whose deletion grace period ended");
        }
    }
}
