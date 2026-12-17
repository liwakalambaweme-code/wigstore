package com.wigstore.wigstore.repository;

import com.wigstore.wigstore.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.time.LocalDateTime;
import java.util.List;
import com.wigstore.wigstore.model.Role;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    // one phone number, one account
    boolean existsByPhoneNumber(String phoneNumber);

    boolean existsByPhoneNumberAndIdNot(String phoneNumber, Long id);

    // accounts whose grace period has run out
    List<User> findByDeletedFalseAndDeletionRequestedAtBefore(LocalDateTime cutoff);

    List<User> findByRole(Role role);
    long countByRole(Role role);
List<User> findByRoleAndEmailConsentTrue(Role role);
}