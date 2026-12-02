package com.decisionhub.backend.util;

import com.decisionhub.backend.dto.CommunityAnalyticsResponseDto;
import com.decisionhub.backend.dto.CommunityDtos;
import com.decisionhub.backend.dto.CommunityReportResponseDto;
import com.decisionhub.backend.dto.DecisionAnalyticsResponseDto;
import com.decisionhub.backend.dto.DecisionReportResponseDto;
import com.decisionhub.backend.dto.DecisionResponse;
import com.decisionhub.backend.dto.OptionVoteAnalyticsDto;
import com.decisionhub.backend.dto.PollResultDtos;
import com.decisionhub.backend.dto.TopCommunityDto;
import com.decisionhub.backend.dto.VotingAnalyticsResponseDto;
import com.lowagie.text.Document;
import com.lowagie.text.DocumentException;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import org.springframework.stereotype.Component;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Formats DecisionHub Milestone 4 report DTOs into structured, readable PDF documents.
 */
@Component
public class ReportPdfExporter {

    private static final DateTimeFormatter TIMESTAMP_FORMAT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");
    private static final DateTimeFormatter DATE_TIME_FORMAT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    private static final Font TITLE_FONT = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 16, Color.BLACK);
    private static final Font META_FONT = FontFactory.getFont(FontFactory.HELVETICA, 9, Color.DARK_GRAY);
    private static final Font SECTION_FONT = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 12, Color.BLACK);
    private static final Font HEADER_FONT = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9, Color.WHITE);
    private static final Font BODY_FONT = FontFactory.getFont(FontFactory.HELVETICA, 9, Color.BLACK);
    private static final Font EMPTY_FONT = FontFactory.getFont(FontFactory.HELVETICA_OBLIQUE, 9, Color.DARK_GRAY);

    private static final Color HEADER_BG = new Color(45, 55, 72);
    private static final Color ZEBRA_BG = new Color(247, 250, 252);
    private static final Color BORDER_COLOR = new Color(203, 213, 224);

    @FunctionalInterface
    private interface PdfBodyWriter {
        void write(Document document) throws DocumentException;
    }

    public byte[] exportDecisionReport(DecisionReportResponseDto report, String generatedBy) {
        return renderPdf("DecisionHub - Decision Report", generatedBy, true, document -> {
            DecisionAnalyticsResponseDto summary = report != null ? report.summary() : null;
            if (summary != null) {
                addSectionTitle(document, "Summary");
                addKeyValueTable(document, List.of(
                        new String[]{"Total Decisions", String.valueOf(summary.totalDecisions())},
                        new String[]{"Active Decisions", String.valueOf(summary.activeCount())},
                        new String[]{"Closed Decisions", String.valueOf(summary.closedCount())},
                        new String[]{"Draft Decisions", String.valueOf(summary.draftCount())},
                        new String[]{"Archived Decisions", String.valueOf(summary.archivedCount())},
                        new String[]{"Public Decisions", String.valueOf(summary.publicCount())},
                        new String[]{"Private Decisions", String.valueOf(summary.privateCount())}
                ));

                addBreakdownSection(document, "By Category", "Category", summary.byCategory());
                addBreakdownSection(document, "By Status", "Status", summary.byStatus());
                addBreakdownSection(document, "By Visibility", "Visibility", summary.byVisibility());
            } else {
                addEmptyMessage(document, "Decision summary is not available.");
            }

            addSectionTitle(document, "Decisions");
            List<DecisionResponse> decisions = report != null && report.decisions() != null
                    ? report.decisions()
                    : List.of();

            PdfPTable table = createTable(new float[]{1.0f, 3.2f, 1.8f, 1.4f, 1.4f, 1.6f, 2.0f, 1.8f});
            addHeaderRow(table, "ID", "Title", "Category", "Status", "Visibility", "Poll Type", "Creator", "Created");
            if (decisions.isEmpty()) {
                addEmptyTableRow(table, 8, "No accessible decisions found.");
            } else {
                for (int i = 0; i < decisions.size(); i++) {
                    DecisionResponse d = decisions.get(i);
                    addDataRow(table, i,
                            str(d.id()),
                            str(d.title()),
                            str(d.category()),
                            str(d.status()),
                            str(d.visibility()),
                            str(d.pollType()),
                            str(d.creatorName()),
                            formatDateTime(d.createdAt()));
                }
            }
            document.add(table);
        });
    }

    public byte[] exportPollResultsReport(PollResultDtos.PollResultResponse report, String generatedBy) {
        return renderPdf("DecisionHub - Poll Results Report", generatedBy, false, document -> {
            if (report == null) {
                addEmptyMessage(document, "Poll results are not available.");
                return;
            }

            addSectionTitle(document, "Poll Summary");
            String winners = report.winnerOptionIds() == null || report.winnerOptionIds().isEmpty()
                    ? "None"
                    : report.winnerOptionIds().stream().map(String::valueOf).collect(Collectors.joining(", "));
            addKeyValueTable(document, List.of(
                    new String[]{"Decision ID", str(report.decisionId())},
                    new String[]{"Decision Title", str(report.decisionTitle())},
                    new String[]{"Poll Type", str(report.pollType())},
                    new String[]{"Total Ballots", String.valueOf(report.totalBallots())},
                    new String[]{"Total Selections", String.valueOf(report.totalSelections())},
                    new String[]{"Winner Option IDs", winners}
            ));

            addSectionTitle(document, "Option Results");
            List<PollResultDtos.OptionResult> options = report.optionResults() != null
                    ? report.optionResults()
                    : List.of();
            PdfPTable table = createTable(new float[]{1.2f, 3.8f, 1.5f, 1.6f, 1.6f});
            addHeaderRow(table, "Option ID", "Option Title", "Vote Count", "Vote Share", "Avg Rating");
            if (options.isEmpty()) {
                addEmptyTableRow(table, 5, "No poll options or votes found.");
            } else {
                for (int i = 0; i < options.size(); i++) {
                    PollResultDtos.OptionResult option = options.get(i);
                    addDataRow(table, i,
                            str(option.optionId()),
                            str(option.optionTitle()),
                            String.valueOf(option.voteCount()),
                            formatPercentage(option.votePercentage()),
                            option.averageRating() != null ? formatDecimal(option.averageRating()) : "-");
                }
            }
            document.add(table);
        });
    }

    public byte[] exportVotingAnalyticsReport(
            VotingAnalyticsResponseDto report,
            Long decisionId,
            String generatedBy
    ) {
        return renderPdf("DecisionHub - Voting Analytics Report", generatedBy, false, document -> {
            if (report == null) {
                addEmptyMessage(document, "Voting analytics data is not available.");
                return;
            }

            addSectionTitle(document, "Summary");
            addKeyValueTable(document, List.of(
                    new String[]{"Scope", decisionId != null ? "Decision ID " + decisionId : "All Accessible Decisions"},
                    new String[]{"Total Ballots", String.valueOf(report.totalBallots())},
                    new String[]{"Total Selections", String.valueOf(report.totalSelections())},
                    new String[]{"Decisions with Voting Activity", String.valueOf(report.decisionsWithVotingActivity())}
            ));

            addBreakdownSection(document, "Votes by Poll Type", "Poll Type", report.byPollType());

            addSectionTitle(document, "Option Distributions");
            List<OptionVoteAnalyticsDto> distributions = report.optionDistributions() != null
                    ? report.optionDistributions()
                    : List.of();
            PdfPTable table = createTable(new float[]{1.2f, 3.8f, 1.5f, 1.6f, 1.6f});
            addHeaderRow(table, "Option ID", "Option Title", "Vote Count", "Percentage", "Avg Rating");
            if (distributions.isEmpty()) {
                addEmptyTableRow(table, 5, decisionId != null
                        ? "No option distribution records found for this decision."
                        : "Select a specific decisionId query parameter or ensure voting activity exists.");
            } else {
                for (int i = 0; i < distributions.size(); i++) {
                    OptionVoteAnalyticsDto opt = distributions.get(i);
                    addDataRow(table, i,
                            str(opt.optionId()),
                            str(opt.title()),
                            String.valueOf(opt.voteCount()),
                            formatPercentage(opt.percentage()),
                            opt.averageRating() != null ? formatDecimal(opt.averageRating()) : "-");
                }
            }
            document.add(table);
        });
    }

    public byte[] exportCommunityReport(CommunityReportResponseDto report, String generatedBy) {
        return renderPdf("DecisionHub - Community Report", generatedBy, true, document -> {
            CommunityAnalyticsResponseDto summary = report != null ? report.summary() : null;
            if (summary != null) {
                addSectionTitle(document, "Summary");
                addKeyValueTable(document, List.of(
                        new String[]{"Total Communities", String.valueOf(summary.totalCommunities())},
                        new String[]{"Total Memberships", String.valueOf(summary.totalMemberships())}
                ));

                addBreakdownSection(document, "Memberships by Role", "Role", summary.byRole());
                addBreakdownSection(document, "Memberships by Status", "Status", summary.byStatus());

                addSectionTitle(document, "Most Active Communities");
                List<TopCommunityDto> topCommunities = summary.mostActiveCommunities() != null
                        ? summary.mostActiveCommunities()
                        : List.of();
                PdfPTable topTable = createTable(new float[]{1.5f, 4.5f, 2.0f});
                addHeaderRow(topTable, "Community ID", "Community Name", "Member Count");
                if (topCommunities.isEmpty()) {
                    addEmptyTableRow(topTable, 3, "No active community ranking data available.");
                } else {
                    for (int i = 0; i < topCommunities.size(); i++) {
                        TopCommunityDto top = topCommunities.get(i);
                        addDataRow(topTable, i,
                                str(top.communityId()),
                                str(top.communityName()),
                                String.valueOf(top.memberCount()));
                    }
                }
                document.add(topTable);
            } else {
                addEmptyMessage(document, "Community summary is not available.");
            }

            addSectionTitle(document, "Communities");
            List<CommunityDtos.CommunityResponse> communities = report != null && report.communities() != null
                    ? report.communities()
                    : List.of();
            PdfPTable table = createTable(new float[]{1.0f, 2.6f, 3.4f, 2.0f, 1.3f, 1.4f, 1.8f});
            addHeaderRow(table, "ID", "Name", "Description", "Creator", "Members", "Decisions", "Created");
            if (communities.isEmpty()) {
                addEmptyTableRow(table, 7, "No communities found.");
            } else {
                for (int i = 0; i < communities.size(); i++) {
                    CommunityDtos.CommunityResponse c = communities.get(i);
                    addDataRow(table, i,
                            str(c.id()),
                            str(c.name()),
                            str(c.description()),
                            str(c.creatorName()),
                            String.valueOf(c.memberCount()),
                            String.valueOf(c.decisionCount()),
                            formatDateTime(c.createdAt()));
                }
            }
            document.add(table);
        });
    }

    private byte[] renderPdf(String title, String generatedBy, boolean landscape, PdfBodyWriter writer) {
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document document = new Document(landscape ? PageSize.A4.rotate() : PageSize.A4, 36, 36, 36, 36);
            PdfWriter.getInstance(document, out);
            document.open();

            Paragraph titlePara = new Paragraph(title, TITLE_FONT);
            titlePara.setSpacingAfter(4f);
            document.add(titlePara);

            String userLabel = (generatedBy == null || generatedBy.isBlank()) ? "Authenticated User" : generatedBy;
            Paragraph metaPara = new Paragraph(
                    "Generated: " + LocalDateTime.now().format(TIMESTAMP_FORMAT) + "   |   Requested by: " + userLabel,
                    META_FONT
            );
            metaPara.setSpacingAfter(12f);
            document.add(metaPara);

            writer.write(document);
            document.close();
            return out.toByteArray();
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to generate PDF report: " + ex.getMessage(), ex);
        }
    }

    private void addSectionTitle(Document document, String title) throws DocumentException {
        Paragraph heading = new Paragraph(title, SECTION_FONT);
        heading.setSpacingBefore(10f);
        heading.setSpacingAfter(6f);
        document.add(heading);
    }

    private void addEmptyMessage(Document document, String message) throws DocumentException {
        Paragraph para = new Paragraph(message, EMPTY_FONT);
        para.setSpacingAfter(6f);
        document.add(para);
    }

    private void addKeyValueTable(Document document, List<String[]> rows) throws DocumentException {
        PdfPTable table = createTable(new float[]{2.5f, 3.5f});
        addHeaderRow(table, "Metric", "Value");
        for (int i = 0; i < rows.size(); i++) {
            String[] row = rows.get(i);
            addDataRow(table, i, row[0], row[1]);
        }
        document.add(table);
    }

    private void addBreakdownSection(
            Document document,
            String sectionTitle,
            String keyHeader,
            Map<String, Long> data
    ) throws DocumentException {
        addSectionTitle(document, sectionTitle);
        PdfPTable table = createTable(new float[]{3.0f, 1.5f});
        addHeaderRow(table, keyHeader, "Count");
        if (data == null || data.isEmpty()) {
            addEmptyTableRow(table, 2, "No breakdown data available.");
        } else {
            int rowIndex = 0;
            for (Map.Entry<String, Long> entry : data.entrySet()) {
                addDataRow(table, rowIndex++, str(entry.getKey()), String.valueOf(entry.getValue()));
            }
        }
        document.add(table);
    }

    private PdfPTable createTable(float[] widths) {
        PdfPTable table = new PdfPTable(widths);
        table.setWidthPercentage(100f);
        table.setSpacingAfter(8f);
        table.setHeaderRows(1);
        return table;
    }

    private void addHeaderRow(PdfPTable table, String... headers) {
        for (String header : headers) {
            PdfPCell cell = new PdfPCell(new Phrase(header, HEADER_FONT));
            cell.setBackgroundColor(HEADER_BG);
            cell.setBorderColor(BORDER_COLOR);
            cell.setPadding(6f);
            cell.setVerticalAlignment(Element.ALIGN_MIDDLE);
            table.addCell(cell);
        }
    }

    private void addDataRow(PdfPTable table, int rowIndex, String... values) {
        Color bg = (rowIndex % 2 == 1) ? ZEBRA_BG : Color.WHITE;
        for (String value : values) {
            PdfPCell cell = new PdfPCell(new Phrase(value != null ? value : "-", BODY_FONT));
            cell.setBackgroundColor(bg);
            cell.setBorderColor(BORDER_COLOR);
            cell.setPadding(5f);
            cell.setVerticalAlignment(Element.ALIGN_MIDDLE);
            table.addCell(cell);
        }
    }

    private void addEmptyTableRow(PdfPTable table, int colspan, String message) {
        PdfPCell cell = new PdfPCell(new Phrase(message, EMPTY_FONT));
        cell.setColspan(colspan);
        cell.setBorderColor(BORDER_COLOR);
        cell.setPadding(6f);
        cell.setHorizontalAlignment(Element.ALIGN_CENTER);
        table.addCell(cell);
    }

    private String str(Object value) {
        if (value == null) {
            return "-";
        }
        String text = String.valueOf(value).trim();
        return text.isEmpty() ? "-" : text;
    }

    private String formatDateTime(LocalDateTime dateTime) {
        return dateTime != null ? dateTime.format(DATE_TIME_FORMAT) : "-";
    }

    private String formatPercentage(double percentage) {
        return String.format(Locale.US, "%.2f%%", percentage);
    }

    private String formatDecimal(double value) {
        return String.format(Locale.US, "%.2f", value);
    }
}
