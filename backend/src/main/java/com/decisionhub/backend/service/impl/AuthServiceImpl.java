
package com.decisionhub.backend.service.impl;

import com.decisionhub.backend.dto.RegisterRequest;
import com.decisionhub.backend.dto.LoginRequest;
import com.decisionhub.backend.dto.AuthResponse;
import com.decisionhub.backend.entity.User;
import com.decisionhub.backend.entity.AccountStatus;
import com.decisionhub.backend.exception.BadRequestException;
import com.decisionhub.backend.exception.ForbiddenException;
import com.decisionhub.backend.exception.UnauthorizedException;
import com.decisionhub.backend.repository.UserRepository;
import com.decisionhub.backend.security.JwtService;
import com.decisionhub.backend.service.AuthService;
import com.decisionhub.backend.dto.ProfileResponse;
import com.decisionhub.backend.dto.SettingsResponse;
import com.decisionhub.backend.dto.UpdateProfileRequest;
import com.decisionhub.backend.dto.UpdateSettingsRequest;
import com.decisionhub.backend.repository.DiscussionCommentRepository;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthServiceImpl implements AuthService {

    private final UserRepository userRepository;
    private final DiscussionCommentRepository discussionCommentRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthServiceImpl(
        UserRepository userRepository,
        DiscussionCommentRepository discussionCommentRepository,
        PasswordEncoder passwordEncoder,
        JwtService jwtService) {
    this.userRepository = userRepository;
    this.discussionCommentRepository = discussionCommentRepository;
    this.passwordEncoder = passwordEncoder;
    this.jwtService = jwtService;
}

    @Override
    public Long registerUser(RegisterRequest request) {

        String email = request.getEmail().trim().toLowerCase();

        if (userRepository.existsByEmail(email)) {
            throw new BadRequestException("Email is already registered");
        }

        User user = new User();
        user.setFullName(request.getFullName());
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.getPassword()));

        User savedUser = userRepository.save(user);
        return savedUser.getId();
    }

    @Override
    public AuthResponse loginUser(LoginRequest request) {

        String email = request.getEmail().trim().toLowerCase();

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new UnauthorizedException("Invalid email or password"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new UnauthorizedException("Invalid email or password");
        }

        if (user.getStatus() != AccountStatus.ACTIVE) {
            throw new ForbiddenException("Account is not active");
        }

        String token = jwtService.generateToken(user.getEmail());

        return new AuthResponse(
                token,
                "Bearer",
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole().name()
        );
    }
       @Override
public ProfileResponse getProfile(String email) {
    User user = userRepository.findByEmail(email)
            .orElseThrow(() ->
                    new UnauthorizedException("User not found"));

    long commentCount =
            discussionCommentRepository.countByUserIdAndDeletedFalse(user.getId());

    return new ProfileResponse(
            user.getId(),
            user.getFullName(),
            user.getEmail(),
            user.getBio(),
            commentCount
    );
}

   @Override
public ProfileResponse updateProfile(
        String email,
        UpdateProfileRequest request) {

    User user = userRepository.findByEmail(email)
            .orElseThrow(() ->
                    new UnauthorizedException("User not found"));

    user.setFullName(request.getFullName().trim());
    user.setBio(request.getBio());

    User savedUser = userRepository.save(user);

    long commentCount =
            discussionCommentRepository.countByUserIdAndDeletedFalse(savedUser.getId());

    return new ProfileResponse(
            savedUser.getId(),
            savedUser.getFullName(),
            savedUser.getEmail(),
            savedUser.getBio(),
            commentCount
    );
}

    @Override
    public SettingsResponse getSettings(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new UnauthorizedException("User not found"));

        return toSettingsResponse(user);
    }

    @Override
    public SettingsResponse updateSettings(
            String email,
            UpdateSettingsRequest request) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new UnauthorizedException("User not found"));

        if (request.getLanguage() != null) {
            user.setLanguage(request.getLanguage());
        }
        if (request.getVotingReminders() != null) {
            user.setVotingReminders(request.getVotingReminders());
        }
        if (request.getComments() != null) {
            user.setCommentNotifications(request.getComments());
        }
        if (request.getDeadlines() != null) {
            user.setDeadlineReminders(request.getDeadlines());
        }
        if (request.getResults() != null) {
            user.setResultNotifications(request.getResults());
        }
        if (request.getProfileVisible() != null) {
            user.setProfileVisible(request.getProfileVisible());
        }
        if (request.getVotesPublic() != null) {
            user.setVotesPublic(request.getVotesPublic());
        }
        if (request.getFindByEmail() != null) {
            user.setFindByEmail(request.getFindByEmail());
        }

        User savedUser = userRepository.save(user);

        return toSettingsResponse(savedUser);
    }

    private SettingsResponse toSettingsResponse(User user) {
        return new SettingsResponse(
                user.getLanguage() != null ? user.getLanguage() : "English",
                user.getVotingReminders() != null ? user.getVotingReminders() : true,
                user.getCommentNotifications() != null ? user.getCommentNotifications() : true,
                user.getDeadlineReminders() != null ? user.getDeadlineReminders() : true,
                user.getResultNotifications() != null ? user.getResultNotifications() : false,
                user.getProfileVisible() != null ? user.getProfileVisible() : true,
                user.getVotesPublic() != null ? user.getVotesPublic() : false,
                user.getFindByEmail() != null ? user.getFindByEmail() : true
        );
    }
}
