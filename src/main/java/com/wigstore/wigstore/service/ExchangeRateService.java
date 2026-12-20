package com.wigstore.wigstore.service;

import com.wigstore.wigstore.model.Currency;
import com.wigstore.wigstore.model.LogLevel;
import com.wigstore.wigstore.model.ExchangeRate;
import com.wigstore.wigstore.repository.ExchangeRateRepository;
import com.wigstore.wigstore.service.rate.RateProvider;
import com.wigstore.wigstore.service.rate.RateUnavailableException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.concurrent.atomic.AtomicBoolean;

// The chalkboard. Everyone reads the rate from here. When the writing is older than 10 minutes
// the clerk (RateProvider) walks to the bank and the board is rewritten. If the bank is closed,
// the board keeps the last number and the master account may write one by hand.
@Service
public class ExchangeRateService {

    private static final Logger log = LoggerFactory.getLogger(ExchangeRateService.class);

    private static final Duration FRESH_FOR = Duration.ofMinutes(10);        // how long a good rate is trusted
    private static final Duration RETRY_AFTER_FAILURE = Duration.ofMinutes(1); // when the bank failed, try again sooner
    private static final Duration FORCE_COOLDOWN = Duration.ofSeconds(30);   // "get a fresh rate" may not be spammed

    // what is written on the chalkboard
    public record Snapshot(BigDecimal rate, Instant fetchedAt, String source) {}

    // what the master console shows
    public record Status(BigDecimal rate, String source, String fetchedAt,
                         boolean automaticWorking, boolean manualAllowed, String lastError) {}

    private final ExchangeRateRepository rateRepository;
    private final RateProvider provider;
    private final SystemLogService systemLog;

    // volatile: shop pages read these without waiting in line behind a slow trip to the bank
    private volatile Snapshot snapshot;              // the chalkboard
    private volatile Instant lastAttempt;            // when the clerk last walked to the bank
    private volatile boolean lastAttemptFailed;
    private volatile String lastError;
    private final AtomicBoolean refreshing = new AtomicBoolean(false);

    public ExchangeRateService(ExchangeRateRepository rateRepository, RateProvider provider,
                               SystemLogService systemLog) {
        this.rateRepository = rateRepository;
        this.provider = provider;
        this.systemLog = systemLog;
    }

    // ---------- reading ----------

    // the current rate; fresh=true asks for a new visit to the bank (allowed at most every 30 seconds)
    // Customers never wait for the bank: if the board has a number, even an old one, they get it at
    // once and a background clerk updates it. Only a payment (fresh=true) or an empty board waits.
    public Snapshot current(boolean fresh) {
        if (!fresh) {
            Snapshot s = snapshot;
            if (s != null) {
                if (isStale()) {
                    refreshInBackground();
                }
                return s;
            }
        }
        return currentBlocking(fresh);
    }

    private boolean isStale() {
        Instant last = lastAttempt;
        return last == null || Duration.between(last, Instant.now())
                .compareTo(lastAttemptFailed ? RETRY_AFTER_FAILURE : FRESH_FOR) >= 0;
    }

    // one helper thread at a time walks to the bank; everyone else carries on
    private void refreshInBackground() {
        if (!refreshing.compareAndSet(false, true)) {
            return;
        }
        Thread t = new Thread(() -> {
            try {
                synchronized (this) {
                    if (isStale()) {
                        refresh();
                    }
                }
            } finally {
                refreshing.set(false);
            }
        }, "rate-refresh");
        t.setDaemon(true);
        t.start();
    }

    // warm the board as soon as the app has started, so the first visitor never waits
    @EventListener(ApplicationReadyEvent.class)
    public void warmUp() {
        refreshInBackground();
    }

    private synchronized Snapshot currentBlocking(boolean fresh) {
        Instant now = Instant.now();
        boolean tooOld = snapshot == null || lastAttempt == null
                || Duration.between(lastAttempt, now).compareTo(lastAttemptFailed ? RETRY_AFTER_FAILURE : FRESH_FOR) >= 0;
        boolean forceAllowed = fresh && (lastAttempt == null
                || Duration.between(lastAttempt, now).compareTo(FORCE_COOLDOWN) >= 0);
        if (tooOld || forceAllowed) {
            refresh();
        }
        if (snapshot == null) {
            throw new IllegalStateException(
                    "No exchange rate is available yet. The master account can set one if the bank is down.");
        }
        return snapshot;
    }

    // used by everything that only needs the number
    public BigDecimal getTodayRate() {
        return current(false).rate();
    }

    // used when a payment is made: always a fresh visit to the bank (unless one just happened)
    public BigDecimal getRateForPayment() {
        return current(true).rate();
    }

    // dollars stay as they are, kwacha = dollars x the current rate
    public BigDecimal convert(BigDecimal usdAmount, Currency target) {
        if (target == Currency.USD) {
            return usdAmount;
        }
        return usdAmount.multiply(getTodayRate()).setScale(2, RoundingMode.HALF_UP);
    }

    // ---------- master console ----------

    public synchronized Status status(boolean retryNow) {
        try {
            if (retryNow) {
                refresh();
            }
            Snapshot s = current(false);
            return new Status(s.rate(), s.source(), s.fetchedAt().toString(),
                    !lastAttemptFailed, lastAttemptFailed, lastError);
        } catch (IllegalStateException noRateAtAll) {
            return new Status(null, null, null, false, true, lastError);
        }
    }

    // Writing a rate by hand. Only allowed while the bank cannot be reached: we always try the bank
    // one more time first, and if it answers we refuse.
    public synchronized Snapshot setManualRate(BigDecimal usdToZmw) {
        if (usdToZmw == null || usdToZmw.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Rate must be greater than zero");
        }
        refresh();
        if (!lastAttemptFailed) {
            throw new IllegalStateException(
                    "The automatic rate from the Bank of Zambia is working, so a manual rate is not allowed.");
        }
        BigDecimal rate = usdToZmw.setScale(4, RoundingMode.HALF_UP);
        String source = "Manual (set by the master account)";
        saveToday(rate, source);
        snapshot = new Snapshot(rate, Instant.now(), source);
        systemLog.record(LogLevel.INFO, "Exchange rate", "The master account set the rate by hand: K" + rate + " for $1.");
        return snapshot;
    }

    // ---------- inside the booth ----------

    // the clerk walks to the bank
    private void refresh() {
        lastAttempt = Instant.now();
        try {
            BigDecimal rate = provider.fetchUsdToZmw().setScale(4, RoundingMode.HALF_UP);
            saveToday(rate, provider.sourceName());
            snapshot = new Snapshot(rate, lastAttempt, provider.sourceName());
            if (lastAttemptFailed) {
                systemLog.record(LogLevel.INFO, "Exchange rate",
                        provider.sourceName() + " rate is working again: K" + rate + " for $1.");
            }
            lastAttemptFailed = false;
            lastError = null;
        } catch (RateUnavailableException e) {
            if (!lastAttemptFailed) {      // only the first failure of a streak is written, so the log is not flooded
                systemLog.record(LogLevel.WARNING, "Exchange rate",
                        provider.sourceName() + " rate could not be fetched: " + e.getMessage()
                        + ". Customers see the last known rate. A manual rate can be set in the master console.");
            }
            lastAttemptFailed = true;
            lastError = e.getMessage();
            log.warn("Exchange rate source failed: {}", e.getMessage(), e);
            if (snapshot == null) {
                snapshot = loadLastSaved();     // after a restart: use the last rate kept in the database
            }
        }
    }

    // keep a history: one row per day
    private void saveToday(BigDecimal rate, String source) {
        ExchangeRate row = rateRepository.findByRateDate(LocalDate.now()).orElseGet(ExchangeRate::new);
        row.setRateDate(LocalDate.now());
        row.setUsdToZmw(rate);
        row.setSource(source);
        row.setFetchedAt(java.time.LocalDateTime.now());
        rateRepository.save(row);
    }

    private Snapshot loadLastSaved() {
        return rateRepository.findTopByOrderByRateDateDesc()
                .map(r -> new Snapshot(r.getUsdToZmw(),
                        r.getFetchedAt().atZone(ZoneId.systemDefault()).toInstant(),
                        "Last saved rate (" + r.getRateDate() + ")"))
                .orElse(null);
    }
}
