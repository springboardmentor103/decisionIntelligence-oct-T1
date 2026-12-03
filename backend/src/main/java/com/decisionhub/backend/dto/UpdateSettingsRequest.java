package com.decisionhub.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdateSettingsRequest {

    @NotBlank
    @Size(max = 30)
    private String language;

    private Boolean votingReminders;
    private Boolean comments;
    private Boolean deadlines;
    private Boolean results;

    private Boolean profileVisible;
    private Boolean votesPublic;
    private Boolean findByEmail;
}