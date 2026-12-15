package com.wigstore.wigstore.service;

import com.wigstore.wigstore.model.LogLevel;
import com.wigstore.wigstore.model.SystemEvent;
import com.wigstore.wigstore.repository.SystemEventRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;

// The system's notebook. Any part of the app can write a line with record(); the master account reads it.
// record() must NEVER make the real work fail, so every problem inside it is swallowed.
@Service
public class SystemLogService {

    private static final Logger log = LoggerFactory.getLogger(SystemLogService.class);
    private static final int KEEP_DAYS = 90;

    private final SystemEventRepository repository;
    private final AtomicInteger writes = new AtomicInteger();

    public SystemLogService(SystemEventRepository repository) {
        this.repository = repository;
    }

    public void record(LogLevel level, String source, String message) {
        try {
            SystemEvent event = new SystemEvent();
            event.setLevel(level);
            event.setSource(cut(source, 60));
            event.setMessage(cut(message, 500));
            repository.save(event);
            if (writes.incrementAndGet() % 50 == 0) {        // tidy up now and then: keep 90 days
                repository.deleteOlderThan(LocalDateTime.now().minusDays(KEEP_DAYS));
            }
        } catch (RuntimeException e) {
            log.warn("Could not write to the system log", e);
        }
    }

    public List<SystemEvent> list(LogLevel level, int limit) {
        PageRequest page = PageRequest.of(0, Math.max(1, Math.min(limit, 500)));
        return level == null
                ? repository.findAllByOrderByCreatedAtDesc(page)
                : repository.findByLevelOrderByCreatedAtDesc(level, page);
    }

    public long unseenCount() {
        return repository.countBySeenFalse();
    }

    public long unseenErrorCount() {
        return repository.countBySeenFalseAndLevel(LogLevel.ERROR);
    }

    @Transactional
    public void markSeen(Long id) {
        repository.findById(id).ifPresent(e -> {
            e.setSeen(true);
            repository.save(e);
        });
    }

    public void markAllSeen() {
        repository.markAllSeen();
    }

    private static String cut(String text, int max) {
        if (text == null) return "";
        return text.length() <= max ? text : text.substring(0, max - 1) + "…";
    }
}
