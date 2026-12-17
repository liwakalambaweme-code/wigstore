package com.wigstore.wigstore.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, unique = true)
    private String email;

    // one phone number, one account
    @Column(nullable = false, unique = true)
    private String phoneNumber;

    @Column(nullable = false)
    private String password; // stored hashed, never plain text

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role = Role.CUSTOMER;

    private boolean emailConsent = false;

    // set by the master account; a blocked user cannot log in or use the API
    private boolean blocked = false;

    @Enumerated(EnumType.STRING)
    private Currency preferredCurrency = Currency.USD;

    @Enumerated(EnumType.STRING)
    private ThemePreference theme = ThemePreference.SYSTEM;

    // set when the owner asks to delete the account; the account is wiped after the grace period
    private LocalDateTime deletionRequestedAt;

    // true once the personal details have been wiped (the row stays so old orders keep working)
    private boolean deleted = false;

    // not saved in the database: tells the login answer that a pending deletion was just cancelled
    @Transient
    private boolean restoredOnLogin = false;

    private LocalDateTime createdAt = LocalDateTime.now();

    public Long getId() { return id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPhoneNumber() { return phoneNumber; }
    public void setPhoneNumber(String phoneNumber) { this.phoneNumber = phoneNumber; }

    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }

    public Role getRole() { return role; }
    public void setRole(Role role) { this.role = role; }

    public boolean isBlocked() { return blocked; }
    public void setBlocked(boolean blocked) { this.blocked = blocked; }

    public boolean isEmailConsent() { return emailConsent; }
    public void setEmailConsent(boolean emailConsent) { this.emailConsent = emailConsent; }

    public Currency getPreferredCurrency() { return preferredCurrency; }
    public void setPreferredCurrency(Currency preferredCurrency) { this.preferredCurrency = preferredCurrency; }

    public ThemePreference getTheme() { return theme; }
    public void setTheme(ThemePreference theme) { this.theme = theme; }

    public LocalDateTime getDeletionRequestedAt() { return deletionRequestedAt; }
    public void setDeletionRequestedAt(LocalDateTime deletionRequestedAt) { this.deletionRequestedAt = deletionRequestedAt; }

    public boolean isDeleted() { return deleted; }
    public void setDeleted(boolean deleted) { this.deleted = deleted; }

    public boolean isRestoredOnLogin() { return restoredOnLogin; }
    public void setRestoredOnLogin(boolean restoredOnLogin) { this.restoredOnLogin = restoredOnLogin; }

    public LocalDateTime getCreatedAt() { return createdAt; }
}