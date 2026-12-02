package com.decisionhub.backend.dto;

/**
 * Consolidated analytics dashboard payload reusing existing Milestone 3 analytics DTOs.
 */
public record AnalyticsDashboardResponseDto(
    AnalyticsOverviewResponseDto overview,
    DecisionAnalyticsResponseDto decisions,
    VotingAnalyticsResponseDto voting,
    CommunityAnalyticsResponseDto communities,
    EngagementAnalyticsResponseDto engagement,
    TrendAnalyticsResponseDto trends
) {
}
