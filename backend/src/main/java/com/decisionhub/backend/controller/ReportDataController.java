package com.decisionhub.backend.controller;

import com.decisionhub.backend.dto.ApiResponseDto;
import com.decisionhub.backend.dto.CommunityReportResponseDto;
import com.decisionhub.backend.dto.DecisionReportResponseDto;
import com.decisionhub.backend.service.ReportDataService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST Controller exposing structured report data endpoints that are not already served
 * by existing Milestone 3 PollResultController or AnalyticsController endpoints.
 */
@RestController
@RequestMapping("/api/v1/reports")
public class ReportDataController {

    private final ReportDataService reportDataService;

    public ReportDataController(ReportDataService reportDataService) {
        this.reportDataService = reportDataService;
    }

    /**
     * Retrieve structured decision report data (summary + accessible decisions).
     */
    @GetMapping("/decisions")
    public ResponseEntity<ApiResponseDto<DecisionReportResponseDto>> getDecisionReport(
            Authentication authentication) {
        String userEmail = authentication != null ? authentication.getName() : null;
        DecisionReportResponseDto response = reportDataService.getDecisionReport(userEmail);
        return ResponseEntity.ok(ApiResponseDto.success("Decision report retrieved successfully", response));
    }

    /**
     * Retrieve structured community report data (membership analytics + community list).
     */
    @GetMapping("/communities")
    public ResponseEntity<ApiResponseDto<CommunityReportResponseDto>> getCommunityReport(
            Authentication authentication) {
        String userEmail = authentication != null ? authentication.getName() : null;
        CommunityReportResponseDto response = reportDataService.getCommunityReport(userEmail);
        return ResponseEntity.ok(ApiResponseDto.success("Community report retrieved successfully", response));
    }
}
