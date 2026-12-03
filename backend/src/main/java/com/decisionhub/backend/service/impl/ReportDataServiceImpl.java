package com.decisionhub.backend.service.impl;

import com.decisionhub.backend.dto.CommunityAnalyticsResponseDto;
import com.decisionhub.backend.dto.CommunityDtos;
import com.decisionhub.backend.dto.CommunityReportResponseDto;
import com.decisionhub.backend.dto.DecisionAnalyticsResponseDto;
import com.decisionhub.backend.dto.DecisionReportResponseDto;
import com.decisionhub.backend.dto.DecisionResponse;
import com.decisionhub.backend.dto.PollResultDtos;
import com.decisionhub.backend.dto.VotingAnalyticsResponseDto;
import com.decisionhub.backend.service.AnalyticsService;
import com.decisionhub.backend.service.CommunityService;
import com.decisionhub.backend.service.DecisionService;
import com.decisionhub.backend.service.PollResultService;
import com.decisionhub.backend.service.ReportDataService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Prepares report datasets for Decision, Poll Results, Voting Analytics, and Community reports
 * by delegating to existing Milestone 3 services without duplicating calculations.
 */
@Service
@Transactional(readOnly = true)
public class ReportDataServiceImpl implements ReportDataService {

    private final DecisionService decisionService;
    private final PollResultService pollResultService;
    private final CommunityService communityService;
    private final AnalyticsService analyticsService;

    public ReportDataServiceImpl(
            DecisionService decisionService,
            PollResultService pollResultService,
            CommunityService communityService,
            AnalyticsService analyticsService) {
        this.decisionService = decisionService;
        this.pollResultService = pollResultService;
        this.communityService = communityService;
        this.analyticsService = analyticsService;
    }

    @Override
    public DecisionReportResponseDto getDecisionReport(String userEmail) {
        DecisionAnalyticsResponseDto summary = analyticsService.getDecisionAnalytics(userEmail);

        Map<Long, DecisionResponse> uniqueDecisions = new LinkedHashMap<>();
        List<DecisionResponse> myDecisions = decisionService.getMyDecisions(userEmail);
        if (myDecisions != null) {
            for (DecisionResponse decision : myDecisions) {
                uniqueDecisions.put(decision.id(), decision);
            }
        }
        List<DecisionResponse> publicDecisions = decisionService.getPublicDecisions();
        if (publicDecisions != null) {
            for (DecisionResponse decision : publicDecisions) {
                uniqueDecisions.putIfAbsent(decision.id(), decision);
            }
        }

        return new DecisionReportResponseDto(summary, new ArrayList<>(uniqueDecisions.values()));
    }

    @Override
    public PollResultDtos.PollResultResponse getPollResultsReport(Long decisionId, String userEmail) {
        return pollResultService.getPollResults(decisionId, userEmail);
    }

    @Override
    public VotingAnalyticsResponseDto getVotingAnalyticsReport(Long decisionId, String userEmail) {
        return analyticsService.getVotingAnalytics(decisionId, userEmail);
    }

    @Override
    public CommunityReportResponseDto getCommunityReport(String userEmail) {
        CommunityAnalyticsResponseDto summary = analyticsService.getCommunityAnalytics(null, userEmail);
        List<CommunityDtos.CommunityResponse> communities = communityService.getAllCommunities();
        return new CommunityReportResponseDto(
                summary,
                communities != null ? communities : List.of()
        );
    }
}
