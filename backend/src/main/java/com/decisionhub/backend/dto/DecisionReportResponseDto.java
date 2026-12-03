package com.decisionhub.backend.dto;

import java.util.List;

/**
 * Decision report payload combining decision summary metrics with accessible decision records.
 */
public record DecisionReportResponseDto(
    DecisionAnalyticsResponseDto summary,
    List<DecisionResponse> decisions
) {
}
