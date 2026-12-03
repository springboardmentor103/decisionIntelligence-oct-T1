package com.decisionhub.backend.service.impl;

import com.decisionhub.backend.dto.CommunityReportResponseDto;
import com.decisionhub.backend.dto.DecisionReportResponseDto;
import com.decisionhub.backend.dto.PollResultDtos;
import com.decisionhub.backend.dto.ReportExportFileDto;
import com.decisionhub.backend.dto.VotingAnalyticsResponseDto;
import com.decisionhub.backend.exception.BadRequestException;
import com.decisionhub.backend.service.ReportDataService;
import com.decisionhub.backend.service.ReportExportService;
import com.decisionhub.backend.util.ReportExcelExporter;
import com.decisionhub.backend.util.ReportPdfExporter;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Coordinates Phase 3 report data retrieval with Phase 4 PDF/Excel formatters.
 */
@Service
@Transactional(readOnly = true)
public class ReportExportServiceImpl implements ReportExportService {

    private static final String EXCEL_MEDIA_TYPE =
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

    private final ReportDataService reportDataService;
    private final ReportPdfExporter pdfExporter;
    private final ReportExcelExporter excelExporter;

    public ReportExportServiceImpl(
            ReportDataService reportDataService,
            ReportPdfExporter pdfExporter,
            ReportExcelExporter excelExporter
    ) {
        this.reportDataService = reportDataService;
        this.pdfExporter = pdfExporter;
        this.excelExporter = excelExporter;
    }

    @Override
    public ReportExportFileDto exportDecisionReportPdf(String userEmail) {
        DecisionReportResponseDto report = reportDataService.getDecisionReport(userEmail);
        byte[] content = pdfExporter.exportDecisionReport(report, userEmail);
        return pdfFile(content, "decisions-report.pdf");
    }

    @Override
    public ReportExportFileDto exportDecisionReportExcel(String userEmail) {
        DecisionReportResponseDto report = reportDataService.getDecisionReport(userEmail);
        byte[] content = excelExporter.exportDecisionReport(report, userEmail);
        return excelFile(content, "decisions-report.xlsx");
    }

    @Override
    public ReportExportFileDto exportPollResultsReportPdf(Long decisionId, String userEmail) {
        validatePositiveDecisionId(decisionId, true);
        PollResultDtos.PollResultResponse report = reportDataService.getPollResultsReport(decisionId, userEmail);
        byte[] content = pdfExporter.exportPollResultsReport(report, userEmail);
        return pdfFile(content, "poll-results-decision-" + decisionId + ".pdf");
    }

    @Override
    public ReportExportFileDto exportPollResultsReportExcel(Long decisionId, String userEmail) {
        validatePositiveDecisionId(decisionId, true);
        PollResultDtos.PollResultResponse report = reportDataService.getPollResultsReport(decisionId, userEmail);
        byte[] content = excelExporter.exportPollResultsReport(report, userEmail);
        return excelFile(content, "poll-results-decision-" + decisionId + ".xlsx");
    }

    @Override
    public ReportExportFileDto exportVotingAnalyticsReportPdf(Long decisionId, String userEmail) {
        validatePositiveDecisionId(decisionId, false);
        VotingAnalyticsResponseDto report = reportDataService.getVotingAnalyticsReport(decisionId, userEmail);
        byte[] content = pdfExporter.exportVotingAnalyticsReport(report, decisionId, userEmail);
        String filename = decisionId != null
                ? "voting-analytics-decision-" + decisionId + ".pdf"
                : "voting-analytics-report.pdf";
        return pdfFile(content, filename);
    }

    @Override
    public ReportExportFileDto exportVotingAnalyticsReportExcel(Long decisionId, String userEmail) {
        validatePositiveDecisionId(decisionId, false);
        VotingAnalyticsResponseDto report = reportDataService.getVotingAnalyticsReport(decisionId, userEmail);
        byte[] content = excelExporter.exportVotingAnalyticsReport(report, decisionId, userEmail);
        String filename = decisionId != null
                ? "voting-analytics-decision-" + decisionId + ".xlsx"
                : "voting-analytics-report.xlsx";
        return excelFile(content, filename);
    }

    @Override
    public ReportExportFileDto exportCommunityReportPdf(String userEmail) {
        CommunityReportResponseDto report = reportDataService.getCommunityReport(userEmail);
        byte[] content = pdfExporter.exportCommunityReport(report, userEmail);
        return pdfFile(content, "communities-report.pdf");
    }

    @Override
    public ReportExportFileDto exportCommunityReportExcel(String userEmail) {
        CommunityReportResponseDto report = reportDataService.getCommunityReport(userEmail);
        byte[] content = excelExporter.exportCommunityReport(report, userEmail);
        return excelFile(content, "communities-report.xlsx");
    }

    private void validatePositiveDecisionId(Long decisionId, boolean required) {
        if (required && decisionId == null) {
            throw new BadRequestException("Decision ID is required");
        }
        if (decisionId != null && decisionId <= 0) {
            throw new BadRequestException("Decision ID must be a positive number");
        }
    }

    private ReportExportFileDto pdfFile(byte[] content, String filename) {
        return new ReportExportFileDto(content, filename, MediaType.APPLICATION_PDF_VALUE);
    }

    private ReportExportFileDto excelFile(byte[] content, String filename) {
        return new ReportExportFileDto(content, filename, EXCEL_MEDIA_TYPE);
    }
}
