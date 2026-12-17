package com.wigstore.wigstore.service;
import java.util.List;
import com.wigstore.wigstore.model.*;
import com.wigstore.wigstore.repository.UserRepository;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }
    public List<User> listAll() {
    return userRepository.findAll();
}

    @Transactional
    public User register(String name, String email, String phoneNumber,
                         String rawPassword, boolean emailConsent) {
        name = InputRules.name(name);
        email = InputRules.email(email);
        phoneNumber = InputRules.phone(phoneNumber);
        InputRules.password(rawPassword);
        if (userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException("An account with this email already exists");
        }
        if (userRepository.existsByPhoneNumber(phoneNumber)) {
            throw new IllegalArgumentException("An account with this phone number already exists");
        }
        User user = new User();
        user.setName(name);
        user.setEmail(email);
        user.setPhoneNumber(phoneNumber);
        user.setPassword(passwordEncoder.encode(rawPassword));
        user.setEmailConsent(emailConsent);
        user.setRole(Role.CUSTOMER);   // never taken from the request
        return userRepository.save(user);
    }

    public User authenticate(String email, String rawPassword) {
        String typed = email == null ? "" : email.trim();
        User user = userRepository.findByEmail(typed)
                .orElseThrow(() -> new IllegalArgumentException(
                        "No account exists with this email. Check the spelling, or create an account."));
        if (user.isDeleted()) {
            throw new IllegalArgumentException(
                    "No account exists with this email. Check the spelling, or create an account.");
        }
        if (!passwordEncoder.matches(rawPassword, user.getPassword())) {
            throw new IllegalArgumentException("Wrong password. Please try again.");
        }
        if (user.isBlocked()) {
            throw new IllegalArgumentException("This account has been blocked. Please contact the shop.");
        }
        // changed their mind within the grace period: logging in cancels the deletion
        if (user.getDeletionRequestedAt() != null) {
            user.setDeletionRequestedAt(null);
            user.setRestoredOnLogin(true);
            userRepository.save(user);
        }
        return user;
    }

    public User getUser(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
    }

    // settings page: details, currency, theme, email consent
    @Transactional
    public User updateProfile(Long userId, String name, String phoneNumber,
                              Currency preferredCurrency, ThemePreference theme,
                              boolean emailConsent) {
        User user = getUser(userId);
        String cleanPhone = InputRules.phone(phoneNumber);
        if (userRepository.existsByPhoneNumberAndIdNot(cleanPhone, userId)) {
            throw new IllegalArgumentException("Another account already uses this phone number");
        }
        user.setName(InputRules.name(name));
        user.setPhoneNumber(cleanPhone);
        user.setPreferredCurrency(preferredCurrency);
        user.setTheme(theme);
        user.setEmailConsent(emailConsent);
        return userRepository.save(user);
    }

    // admin only (the controller enforces who may call this)
    @Transactional
    public User changeRole(Long userId, Role newRole) {
        User user = getUser(userId);
        user.setRole(newRole);
        return userRepository.save(user);
    }

    // the master account changes someone's role (never its own, and never leaves the shop without a master)
    @Transactional
    public User changeRole(Long actorId, Long userId, Role newRole) {
        if (newRole == null) {
            throw new IllegalArgumentException("Role is required");
        }
        if (actorId.equals(userId)) {
            throw new IllegalArgumentException("You cannot change your own role");
        }
        User user = getUser(userId);
        if (user.getRole() == Role.ADMIN && newRole != Role.ADMIN
                && userRepository.countByRole(Role.ADMIN) <= 1) {
            throw new IllegalStateException("There must always be at least one master account");
        }
        user.setRole(newRole);
        return userRepository.save(user);
    }

    // block or unblock an account (master account only; the controller enforces who may call this)
    @Transactional
    public User setBlocked(Long actorId, Long userId, boolean blocked) {
        if (blocked && actorId.equals(userId)) {
            throw new IllegalArgumentException("You cannot block your own account");
        }
        User user = getUser(userId);
        if (blocked && user.getRole() == Role.ADMIN) {
            throw new IllegalArgumentException("A master account cannot be blocked. Change its role first.");
        }
        user.setBlocked(blocked);
        return userRepository.save(user);
    }

    // a logged-in user changes their own password
    @Transactional
    public void changePassword(Long userId, String currentPassword, String newPassword) {
        User user = getUser(userId);
        if (currentPassword == null || !passwordEncoder.matches(currentPassword, user.getPassword())) {
            throw new IllegalArgumentException("Your current password is wrong");
        }
        InputRules.password(newPassword);
        if (newPassword.equals(currentPassword)) {
            throw new IllegalArgumentException("The new password must be different from the current one");
        }
        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);
    }
}