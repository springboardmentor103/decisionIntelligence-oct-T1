package com.decisionhub.backend.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class SettingsResponse {

    private String language;

    private Boolean votingReminders;
    private Boolean comments;
    private Boolean deadlines;
    private Boolean results;

    private Boolean profileVisible;
    private Boolean votesPublic;
    private Boolean findByEmail;
}