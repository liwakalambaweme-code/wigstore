package com.wigstore.wigstore.controller;

import com.wigstore.wigstore.model.LogLevel;
import com.wigstore.wigstore.model.SystemEvent;
import com.wigstore.wigstore.service.SystemLogService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// the master account's activity log (everything under /api/admin/** needs the ADMIN role)
@RestController
@RequestMapping("/api/admin/system-events")
public class AdminSystemEventController {

    public record EventResponse(Long id, String level, String source, String message, String createdAt, boolean seen) {}

    public record Unseen(long total, long errors) {}

    private final SystemLogService logService;

    public AdminSystemEventController(SystemLogService logService) {
        this.logService = logService;
    }

    private static EventResponse toResponse(SystemEvent e) {
        return new EventResponse(e.getId(), e.getLevel().name(), e.getSource(), e.getMessage(),
                e.getCreatedAt().toString(), e.isSeen());
    }

    // newest first; ?level=ERROR (or WARNING, INFO) filters; ?limit= up to 500
    @GetMapping
    public List<EventResponse> list(@RequestParam(required = false) String level,
                                    @RequestParam(defaultValue = "200") int limit) {
        LogLevel wanted = (level == null || level.isBlank()) ? null : LogLevel.valueOf(level.trim().toUpperCase());
        return logService.list(wanted, limit).stream().map(AdminSystemEventController::toResponse).toList();
    }

    @GetMapping("/unseen-count")
    public Unseen unseen() {
        return new Unseen(logService.unseenCount(), logService.unseenErrorCount());
    }

    @PutMapping("/{id}/seen")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void seen(@PathVariable Long id) {
        logService.markSeen(id);
    }

    @PutMapping("/seen-all")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void seenAll() {
        logService.markAllSeen();
    }
}
