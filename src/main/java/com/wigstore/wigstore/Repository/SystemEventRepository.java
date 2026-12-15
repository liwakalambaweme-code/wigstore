package com.wigstore.wigstore.repository;

import com.wigstore.wigstore.model.LogLevel;
import com.wigstore.wigstore.model.SystemEvent;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

public interface SystemEventRepository extends JpaRepository<SystemEvent, Long> {

    List<SystemEvent> findAllByOrderByCreatedAtDesc(Pageable page);

    List<SystemEvent> findByLevelOrderByCreatedAtDesc(LogLevel level, Pageable page);

    long countBySeenFalse();

    long countBySeenFalseAndLevel(LogLevel level);

    @Transactional
    @Modifying
    @Query("update SystemEvent e set e.seen = true where e.seen = false")
    int markAllSeen();

    @Transactional
    @Modifying
    @Query("delete from SystemEvent e where e.createdAt < :before")
    int deleteOlderThan(@Param("before") LocalDateTime before);
}
