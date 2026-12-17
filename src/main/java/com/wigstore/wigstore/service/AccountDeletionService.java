package com.wigstore.wigstore.service;

import com.wigstore.wigstore.model.*;
import com.wigstore.wigstore.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

// "Delete my account", the way Twitter does it:
//  1. the owner types their password -> the account is marked for deletion (nothing is lost yet)
//  2. logging in again within the grace period cancels it (see UserService.authenticate)
//  3. after the grace period a background job wipes the personal details
// We never delete the user's row: old orders and receipts point at it. We overwrite it instead.
@Service
public class AccountDeletionService {

    private final UserRepository userRepository;
    private final OrderRepository orderRepository;
    private final CartItemRepository cartItemRepository;
    private final WishlistItemRepository wishlistItemRepository;
    private final SubscriberRepository subscriberRepository;
    private final ReviewRepository reviewRepository;
    private final SystemLogService log;
    private final int graceDays;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public AccountDeletionService(UserRepository userRepository,
                                  OrderRepository orderRepository,
                                  CartItemRepository cartItemRepository,
                                  WishlistItemRepository wishlistItemRepository,
                                  SubscriberRepository subscriberRepository,
                                  ReviewRepository reviewRepository,
                                  SystemLogService log,
                                  @Value("${app.account.deletion-days:14}") int graceDays) {
        this.userRepository = userRepository;
        this.orderRepository = orderRepository;
        this.cartItemRepository = cartItemRepository;
        this.wishlistItemRepository = wishlistItemRepository;
        this.subscriberRepository = subscriberRepository;
        this.reviewRepository = reviewRepository;
        this.log = log;
        this.graceDays = graceDays;
    }

    // returns the date the account will be wiped
    @Transactional
    public LocalDateTime requestDeletion(Long userId, String password) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        // sellers and masters run the shop; losing them by accident would lock the shop
        if (user.getRole() != Role.CUSTOMER) {
            throw new IllegalArgumentException(
                    "Seller and master accounts cannot be deleted here. Ask the master account to make you a customer first.");
        }
        if (password == null || !passwordEncoder.matches(password, user.getPassword())) {
            throw new IllegalArgumentException("Your password is wrong");
        }
        // the seller still has to deliver (or the money is still on its way)
        for (Order order : orderRepository.findByCustomerIdOrderByCreatedAtDesc(userId)) {
            OrderStatus s = order.getStatus();
            if (s == OrderStatus.PENDING || s == OrderStatus.PAID || s == OrderStatus.SHIPPED) {
                throw new IllegalArgumentException("You still have an order in progress (#" + order.getId()
                        + "). Please wait until it is delivered, or cancel it first.");
            }
        }

        if (user.getDeletionRequestedAt() == null) {
            user.setDeletionRequestedAt(LocalDateTime.now());
            userRepository.save(user);
            log.record(LogLevel.INFO, "accounts", "Account #" + userId + " asked to be deleted");
        }
        return user.getDeletionRequestedAt().plusDays(graceDays);
    }

    // called by the background job: wipes every account whose grace period is over
    @Transactional
    public int wipeDueAccounts() {
        List<User> due = userRepository.findByDeletedFalseAndDeletionRequestedAtBefore(
                LocalDateTime.now().minusDays(graceDays));
        for (User user : due) {
            wipe(user);
        }
        return due.size();
    }

    private void wipe(User user) {
        Long id = user.getId();

        cartItemRepository.deleteAll(cartItemRepository.findByUserId(id));
        wishlistItemRepository.deleteAll(wishlistItemRepository.findByUserId(id));

        // stop the "new wigs" emails
        if (user.getEmail() != null) {
            subscriberRepository.findByEmail(user.getEmail().trim().toLowerCase())
                    .ifPresent(subscriberRepository::delete);
        }

        // the review stays (it helps the shop) but without their name
        List<Review> reviews = reviewRepository.findByOrderCustomerId(id);
        for (Review review : reviews) {
            review.setAuthorName("Former customer");
        }
        reviewRepository.saveAll(reviews);

        // Overwrite the personal details. The email, name, phone and password columns cannot
        // be empty in the database, so they get unique placeholders instead of NULL.
        user.setName("Deleted account");
        user.setEmail("deleted-" + id + "@deleted.invalid");
        user.setPhoneNumber("deleted-" + id);
        user.setPassword(passwordEncoder.encode(UUID.randomUUID().toString()));   // nobody knows it
        user.setEmailConsent(false);
        user.setBlocked(false);
        user.setDeleted(true);
        userRepository.save(user);

        log.record(LogLevel.INFO, "accounts", "Account #" + id + " was wiped after the grace period");
    }
}
