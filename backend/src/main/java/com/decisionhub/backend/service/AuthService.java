package com.decisionhub.backend.service;

import com.decisionhub.backend.dto.RegisterRequest;
import com.decisionhub.backend.dto.LoginRequest;
import com.decisionhub.backend.dto.AuthResponse;
import com.decisionhub.backend.dto.ProfileResponse;
import com.decisionhub.backend.dto.SettingsResponse;
import com.decisionhub.backend.dto.UpdateProfileRequest;
import com.decisionhub.backend.dto.UpdateSettingsRequest;

public interface AuthService {

    Long registerUser(RegisterRequest request);

    AuthResponse loginUser(LoginRequest request);

    ProfileResponse getProfile(String email);

    ProfileResponse updateProfile(String email, UpdateProfileRequest request);

    SettingsResponse getSettings(String email);

    SettingsResponse updateSettings(String email, UpdateSettingsRequest request);

    void requestPasswordReset(String email);

    void resetPassword(String token, String newPassword);
}