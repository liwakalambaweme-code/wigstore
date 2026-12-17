package com.wigstore.wigstore.config;

import com.wigstore.wigstore.model.User;
import com.wigstore.wigstore.repository.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Optional;

// A token lasts 12 hours, so blocking someone must also cancel tokens they already hold.
// On every request that carries a valid token we look the user up and refuse if they are
// blocked, waiting to be deleted, or no longer exist.
public class BlockedUserFilter extends OncePerRequestFilter {

    private final UserRepository userRepository;

    public BlockedUserFilter(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain chain) throws ServletException, IOException {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth instanceof JwtAuthenticationToken) {
            Optional<User> user = userRepository.findById(Long.valueOf(auth.getName()));
            if (user.isEmpty() || user.get().isBlocked() || user.get().isDeleted()
                    || user.get().getDeletionRequestedAt() != null) {
                response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                response.setContentType("application/json");
                response.getWriter().write(
                        "{\"error\":\"This account is blocked, scheduled for deletion, or no longer exists\",\"blocked\":true}");
                return;
            }
        }
        chain.doFilter(request, response);
    }
}
