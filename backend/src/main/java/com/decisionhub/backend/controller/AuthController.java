package com.decisionhub.backend.controller;

import com.decisionhub.backend.dto.RegisterRequest;
import com.decisionhub.backend.dto.LoginRequest;
import com.decisionhub.backend.dto.AuthResponse;
import com.decisionhub.backend.dto.ProfileResponse;
import com.decisionhub.backend.dto.SettingsResponse;
import com.decisionhub.backend.dto.UpdateProfileRequest;
import com.decisionhub.backend.dto.UpdateSettingsRequest;
import com.decisionhub.backend.dto.ForgotPasswordRequest;
import com.decisionhub.backend.dto.ResetPasswordRequest;

import com.decisionhub.backend.service.AuthService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.Authentication;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    // User Registration
    @PostMapping("/register")
    public ResponseEntity<Map<String, Object>> register(
            @Valid @RequestBody RegisterRequest request) {

        Long userId = authService.registerUser(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(Map.of(
                        "message", "User registered successfully",
                        "userId", userId
                ));
    }

    // User Login
    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(
            @Valid @RequestBody LoginRequest request) {

        AuthResponse response = authService.loginUser(request);

        return ResponseEntity.ok(response);
    }

    // Request password reset
    @PostMapping("/forgot-password")
    public ResponseEntity<Map<String, String>> forgotPassword(
            @Valid @RequestBody ForgotPasswordRequest request) {

        authService.requestPasswordReset(request.getEmail());

        return ResponseEntity.ok(Map.of(
                "message",
                "If an account exists with that email, password reset instructions will be sent."
        ));
    }

    // Reset password using token
    @PostMapping("/reset-password")
    public ResponseEntity<Map<String, String>> resetPassword(
            @Valid @RequestBody ResetPasswordRequest request) {

        authService.resetPassword(
                request.getToken(),
                request.getNewPassword()
        );

        return ResponseEntity.ok(Map.of(
                "message",
                "Password updated successfully. Please sign in with your new password."
        ));
    }

    // Get logged-in user's profile
    @GetMapping("/me")
    public ResponseEntity<ProfileResponse> getProfile(
            Authentication authentication) {

        return ResponseEntity.ok(
                authService.getProfile(authentication.getName())
        );
    }

    // Update logged-in user's profile
    @PutMapping("/me")
    public ResponseEntity<ProfileResponse> updateProfile(
            @Valid @RequestBody UpdateProfileRequest request,
            Authentication authentication) {

        return ResponseEntity.ok(
                authService.updateProfile(authentication.getName(), request)
        );
    }

    // Get logged-in user's settings
    @GetMapping("/settings")
    public ResponseEntity<SettingsResponse> getSettings(
            Authentication authentication) {

        return ResponseEntity.ok(
                authService.getSettings(authentication.getName())
        );
    }

    // Update logged-in user's settings
    @PutMapping("/settings")
    public ResponseEntity<SettingsResponse> updateSettings(
            @RequestBody UpdateSettingsRequest request,
            Authentication authentication) {

        return ResponseEntity.ok(
                authService.updateSettings(authentication.getName(), request)
        );
    }
}