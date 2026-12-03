package com.decisionhub.backend.dto;

import java.util.List;

/**
 * Community report payload combining community analytics summary with community records.
 */
public record CommunityReportResponseDto(
    CommunityAnalyticsResponseDto summary,
    List<CommunityDtos.CommunityResponse> communities
) {
}
