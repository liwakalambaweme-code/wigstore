package com.wigstore.wigstore.controller;

import com.wigstore.wigstore.dto.ApiDtos.*;
import com.wigstore.wigstore.dto.ApiMapper;
import com.wigstore.wigstore.service.AccountDeletionService;
import com.wigstore.wigstore.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
public class UserController {

    private final UserService userService;
    private final AccountDeletionService accountDeletionService;
    private final ApiMapper mapper;

    public UserController(UserService userService, AccountDeletionService accountDeletionService,
                          ApiMapper mapper) {
        this.userService = userService;
        this.accountDeletionService = accountDeletionService;
        this.mapper = mapper;
    }

    // settings page
    @GetMapping("/api/users/me")
    public UserResponse me(@CurrentUserId Long userId) {
        return mapper.toUser(userService.getUser(userId));
    }

    @PutMapping("/api/users/me")
    public UserResponse updateMe(@CurrentUserId Long userId, @RequestBody UpdateProfileRequest r) {
        return mapper.toUser(userService.updateProfile(userId, r.name(), r.phoneNumber(),
                r.preferredCurrency(), r.theme(), r.emailConsent()));
    }

    // admin only (enforced in SecurityConfig)
    @GetMapping("/api/admin/users")
    public List<UserResponse> allUsers() {
        return userService.listAll().stream().map(mapper::toUser).toList();
    }

    @PutMapping("/api/admin/users/{id}/role")
    public UserResponse changeRole(@CurrentUserId Long actorId, @PathVariable Long id,
                                   @RequestBody ChangeRoleRequest r) {
        return mapper.toUser(userService.changeRole(actorId, id, r.role()));
    }

    @PutMapping("/api/admin/users/{id}/block")
    public UserResponse block(@CurrentUserId Long actorId, @PathVariable Long id) {
        return mapper.toUser(userService.setBlocked(actorId, id, true));
    }

    @PutMapping("/api/admin/users/{id}/unblock")
    public UserResponse unblock(@CurrentUserId Long actorId, @PathVariable Long id) {
        return mapper.toUser(userService.setBlocked(actorId, id, false));
    }

    // "delete my account": needs the password; the wipe happens after the grace period
    @PostMapping("/api/users/me/deletion")
    public DeletionScheduledResponse requestDeletion(@CurrentUserId Long userId,
                                                     @RequestBody DeleteAccountRequest r) {
        return new DeletionScheduledResponse(accountDeletionService.requestDeletion(userId, r.password()));
    }

    // any logged-in user, for their own account
    @PutMapping("/api/users/me/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changePassword(@CurrentUserId Long userId, @RequestBody ChangePasswordRequest r) {
        userService.changePassword(userId, r.currentPassword(), r.newPassword());
    }
}