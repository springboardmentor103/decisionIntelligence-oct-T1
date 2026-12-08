package com.decisionhub.backend.controller;

import com.decisionhub.backend.dto.ReportExportFileDto;
import com.decisionhub.backend.service.ReportExportService;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.nio.charset.StandardCharsets;

/**
 * REST controller for downloading PDF and Excel (.xlsx) exports of DecisionHub reports.
 */
@RestController
@RequestMapping("/api/v1/reports/export")
public class ReportExportController {

    private final ReportExportService reportExportService;

    public ReportExportController(ReportExportService reportExportService) {
        this.reportExportService = reportExportService;
    }

    @GetMapping("/decisions/pdf")
    public ResponseEntity<byte[]> exportDecisionsPdf(Authentication authentication) {
        return toDownloadResponse(reportExportService.exportDecisionReportPdf(extractEmail(authentication)));
    }

    @GetMapping("/decisions/excel")
    public ResponseEntity<byte[]> exportDecisionsExcel(Authentication authentication) {
        return toDownloadResponse(reportExportService.exportDecisionReportExcel(extractEmail(authentication)));
    }

    @GetMapping("/poll-results/{decisionId}/pdf")
    public ResponseEntity<byte[]> exportPollResultsPdf(
            @PathVariable Long decisionId,
            Authentication authentication) {
        return toDownloadResponse(reportExportService.exportPollResultsReportPdf(decisionId, extractEmail(authentication)));
    }

    @GetMapping("/poll-results/{decisionId}/excel")
    public ResponseEntity<byte[]> exportPollResultsExcel(
            @PathVariable Long decisionId,
            Authentication authentication) {
        return toDownloadResponse(reportExportService.exportPollResultsReportExcel(decisionId, extractEmail(authentication)));
    }

    @GetMapping("/voting-analytics/pdf")
    public ResponseEntity<byte[]> exportVotingAnalyticsPdf(
            @RequestParam(required = false) Long decisionId,
            Authentication authentication) {
        return toDownloadResponse(
                reportExportService.exportVotingAnalyticsReportPdf(decisionId, extractEmail(authentication)));
    }

    @GetMapping("/voting-analytics/excel")
    public ResponseEntity<byte[]> exportVotingAnalyticsExcel(
            @RequestParam(required = false) Long decisionId,
            Authentication authentication) {
        return toDownloadResponse(
                reportExportService.exportVotingAnalyticsReportExcel(decisionId, extractEmail(authentication)));
    }

    @GetMapping("/communities/pdf")
    public ResponseEntity<byte[]> exportCommunitiesPdf(Authentication authentication) {
        return toDownloadResponse(reportExportService.exportCommunityReportPdf(extractEmail(authentication)));
    }

    @GetMapping("/communities/excel")
    public ResponseEntity<byte[]> exportCommunitiesExcel(Authentication authentication) {
        return toDownloadResponse(reportExportService.exportCommunityReportExcel(extractEmail(authentication)));
    }

    private String extractEmail(Authentication authentication) {
        return authentication != null ? authentication.getName() : null;
    }

    private ResponseEntity<byte[]> toDownloadResponse(ReportExportFileDto file) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType(file.contentType()));
        headers.setContentDisposition(ContentDisposition.attachment()
                .filename(file.filename(), StandardCharsets.UTF_8)
                .build());
        headers.setContentLength(file.content().length);
        return ResponseEntity.ok()
                .headers(headers)
                .body(file.content());
    }
}
