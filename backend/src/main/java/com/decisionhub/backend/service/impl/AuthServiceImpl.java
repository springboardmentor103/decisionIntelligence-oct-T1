package com.decisionhub.backend.service.impl;

import com.decisionhub.backend.dto.RegisterRequest;
import com.decisionhub.backend.dto.LoginRequest;
import com.decisionhub.backend.dto.AuthResponse;
import com.decisionhub.backend.dto.ProfileResponse;
import com.decisionhub.backend.dto.SettingsResponse;
import com.decisionhub.backend.dto.UpdateProfileRequest;
import com.decisionhub.backend.dto.UpdateSettingsRequest;
import org.springframework.transaction.annotation.Transactional;

import com.decisionhub.backend.entity.User;
import com.decisionhub.backend.entity.AccountStatus;
import com.decisionhub.backend.entity.PasswordResetToken;

import com.decisionhub.backend.exception.BadRequestException;
import com.decisionhub.backend.exception.ForbiddenException;
import com.decisionhub.backend.exception.UnauthorizedException;

import com.decisionhub.backend.repository.UserRepository;
import com.decisionhub.backend.repository.PasswordResetTokenRepository;
import com.decisionhub.backend.repository.DiscussionCommentRepository;

import com.decisionhub.backend.security.JwtService;
import com.decisionhub.backend.service.AuthService;
import com.decisionhub.backend.service.EmailService;

import org.springframework.mail.MailException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.HexFormat;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Service
public class AuthServiceImpl implements AuthService {

    private static final Logger logger =
            LoggerFactory.getLogger(AuthServiceImpl.class);

    private static final SecureRandom secureRandom = new SecureRandom();

    private final UserRepository userRepository;
    private final DiscussionCommentRepository discussionCommentRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final EmailService emailService;

    public AuthServiceImpl(
            UserRepository userRepository,
            DiscussionCommentRepository discussionCommentRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            PasswordResetTokenRepository passwordResetTokenRepository,
            EmailService emailService) {

        this.userRepository = userRepository;
        this.discussionCommentRepository = discussionCommentRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.passwordResetTokenRepository = passwordResetTokenRepository;
        this.emailService = emailService;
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

    // Request a password reset email
    @Override
    @Transactional
    public void requestPasswordReset(String email) {

        String normalizedEmail = email.trim().toLowerCase();

        User user = userRepository.findByEmail(normalizedEmail)
                .orElse(null);

        // Return normally even when the email is not registered.
        if (user == null) {
            return;
        }

        // Invalidate any previous reset tokens.
        passwordResetTokenRepository.deleteByUserId(user.getId());

        // Generate a secure random token.
        byte[] randomBytes = new byte[32];
        secureRandom.nextBytes(randomBytes);

        String rawToken = Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(randomBytes);

        // Store only the SHA-256 hash of the token.
        String tokenHash = hashToken(rawToken);

        PasswordResetToken resetToken = new PasswordResetToken(
                user,
                tokenHash,
                Instant.now().plus(15, ChronoUnit.MINUTES)
        );

        passwordResetTokenRepository.save(resetToken);

        try {
            emailService.sendPasswordResetEmail(
                    normalizedEmail,
                    rawToken
            );
        } catch (MailException exception) {
            passwordResetTokenRepository.delete(resetToken);

            logger.error(
                    "Unable to send password reset email. Please check SMTP configuration.",
                    exception
            );
        }
    }

    // Reset the password using a valid token
    @Override
    @Transactional
    public void resetPassword(String token, String newPassword) {

        String tokenHash = hashToken(token);

        PasswordResetToken resetToken =
        passwordResetTokenRepository.findByTokenHashWithUser(tokenHash)
                .orElseThrow(() ->
                        new BadRequestException(
                                "Invalid or expired password reset link"
                        ));

        if (resetToken.isUsed()
                || resetToken.getExpiresAt().isBefore(Instant.now())) {

            throw new BadRequestException(
                    "Invalid or expired password reset link"
            );
        }

        User user = resetToken.getUser();

        // Save the new encoded password.
        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);

        // Make the reset token unusable.
        resetToken.setUsed(true);
        passwordResetTokenRepository.save(resetToken);
    }

    // Hash the reset token using SHA-256.
    private String hashToken(String token) {

        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hashedBytes = digest.digest(
                    token.getBytes(java.nio.charset.StandardCharsets.UTF_8)
            );

            return HexFormat.of().formatHex(hashedBytes);

        } catch (Exception exception) {
            throw new IllegalStateException(
                    "Unable to process password reset token",
                    exception
            );
        }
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