package com.decisionhub.backend.service;

import com.decisionhub.backend.dto.CommunityReportResponseDto;
import com.decisionhub.backend.dto.DecisionReportResponseDto;
import com.decisionhub.backend.dto.PollResultDtos;
import com.decisionhub.backend.dto.VotingAnalyticsResponseDto;

/**
 * Service preparing structured data for the four required DecisionHub reports
 * by reusing existing decision, poll result, community, and analytics services.
 */
public interface ReportDataService {

    DecisionReportResponseDto getDecisionReport(String userEmail);

    PollResultDtos.PollResultResponse getPollResultsReport(Long decisionId, String userEmail);

    VotingAnalyticsResponseDto getVotingAnalyticsReport(Long decisionId, String userEmail);

    CommunityReportResponseDto getCommunityReport(String userEmail);
}
