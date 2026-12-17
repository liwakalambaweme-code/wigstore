package com.wigstore.wigstore.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

// switches on @Scheduled jobs (the account clean-up runs from here)
@Configuration
@EnableScheduling
public class SchedulingConfig {
}
