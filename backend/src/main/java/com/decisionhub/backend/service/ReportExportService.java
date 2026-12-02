package com.decisionhub.backend.service;

import com.decisionhub.backend.dto.ReportExportFileDto;

/**
 * Generates downloadable PDF and Excel (.xlsx) files for DecisionHub Milestone 4 reports.
 */
public interface ReportExportService {

    ReportExportFileDto exportDecisionReportPdf(String userEmail);

    ReportExportFileDto exportDecisionReportExcel(String userEmail);

    ReportExportFileDto exportPollResultsReportPdf(Long decisionId, String userEmail);

    ReportExportFileDto exportPollResultsReportExcel(Long decisionId, String userEmail);

    ReportExportFileDto exportVotingAnalyticsReportPdf(Long decisionId, String userEmail);

    ReportExportFileDto exportVotingAnalyticsReportExcel(Long decisionId, String userEmail);

    ReportExportFileDto exportCommunityReportPdf(String userEmail);

    ReportExportFileDto exportCommunityReportExcel(String userEmail);
}
