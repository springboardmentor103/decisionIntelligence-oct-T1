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
import org.apache.poi.ss.usermodel.BorderStyle;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.FillPatternType;
import org.apache.poi.ss.usermodel.Font;
import org.apache.poi.ss.usermodel.IndexedColors;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Component;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Formats DecisionHub Milestone 4 report DTOs into structured Excel (.xlsx) workbooks.
 */
@Component
public class ReportExcelExporter {

    private static final DateTimeFormatter TIMESTAMP_FORMAT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");
    private static final DateTimeFormatter DATE_TIME_FORMAT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");
    private static final int MAX_COLUMN_WIDTH = 55 * 256;

    @FunctionalInterface
    private interface WorkbookPopulator {
        void populate(Workbook workbook, SheetStyles styles);
    }

    private record SheetStyles(CellStyle title, CellStyle header, CellStyle body, CellStyle decimal) {
    }

    public byte[] exportDecisionReport(DecisionReportResponseDto report, String generatedBy) {
        return renderWorkbook((workbook, styles) -> {
            Sheet summarySheet = workbook.createSheet("Decision Summary");
            int rowIdx = writeMetadataHeader(summarySheet, styles, "DecisionHub - Decision Report", generatedBy);

            DecisionAnalyticsResponseDto summary = report != null ? report.summary() : null;
            if (summary != null) {
                rowIdx = writeHeaderRow(summarySheet, styles, rowIdx, "Metric", "Value");
                rowIdx = writeKeyValueRow(summarySheet, styles, rowIdx, "Total Decisions", summary.totalDecisions());
                rowIdx = writeKeyValueRow(summarySheet, styles, rowIdx, "Active Decisions", summary.activeCount());
                rowIdx = writeKeyValueRow(summarySheet, styles, rowIdx, "Closed Decisions", summary.closedCount());
                rowIdx = writeKeyValueRow(summarySheet, styles, rowIdx, "Draft Decisions", summary.draftCount());
                rowIdx = writeKeyValueRow(summarySheet, styles, rowIdx, "Archived Decisions", summary.archivedCount());
                rowIdx = writeKeyValueRow(summarySheet, styles, rowIdx, "Public Decisions", summary.publicCount());
                rowIdx = writeKeyValueRow(summarySheet, styles, rowIdx, "Private Decisions", summary.privateCount());

                rowIdx++;
                rowIdx = writeBreakdownBlock(summarySheet, styles, rowIdx, "Category", summary.byCategory());
                rowIdx++;
                rowIdx = writeBreakdownBlock(summarySheet, styles, rowIdx, "Status", summary.byStatus());
                rowIdx++;
                writeBreakdownBlock(summarySheet, styles, rowIdx, "Visibility", summary.byVisibility());
            } else {
                writeEmptyRow(summarySheet, styles, rowIdx, "Decision summary is not available.");
            }
            autoSizeColumns(summarySheet, 2);

            Sheet listSheet = workbook.createSheet("Decisions");
            int listRow = writeHeaderRow(listSheet, styles, 0,
                    "ID", "Title", "Description", "Category", "Visibility", "Status",
                    "Poll Type", "Creator", "Community ID", "Community Poll", "Deadline", "Created At");
            List<DecisionResponse> decisions = report != null && report.decisions() != null
                    ? report.decisions()
                    : List.of();
            if (decisions.isEmpty()) {
                writeEmptyRow(listSheet, styles, listRow, "No accessible decisions found.");
            } else {
                for (DecisionResponse d : decisions) {
                    Row row = listSheet.createRow(listRow++);
                    setCellValue(row.createCell(0), d.id(), styles.body());
                    setCellValue(row.createCell(1), str(d.title()), styles.body());
                    setCellValue(row.createCell(2), str(d.description()), styles.body());
                    setCellValue(row.createCell(3), str(d.category()), styles.body());
                    setCellValue(row.createCell(4), str(d.visibility()), styles.body());
                    setCellValue(row.createCell(5), str(d.status()), styles.body());
                    setCellValue(row.createCell(6), str(d.pollType()), styles.body());
                    setCellValue(row.createCell(7), str(d.creatorName()), styles.body());
                    setCellValue(row.createCell(8), d.communityId(), styles.body());
                    setCellValue(row.createCell(9), d.communityPoll() != null ? d.communityPoll().toString() : "-", styles.body());
                    setCellValue(row.createCell(10), formatDateTime(d.deadline()), styles.body());
                    setCellValue(row.createCell(11), formatDateTime(d.createdAt()), styles.body());
                }
            }
            autoSizeColumns(listSheet, 12);
        });
    }

    public byte[] exportPollResultsReport(PollResultDtos.PollResultResponse report, String generatedBy) {
        return renderWorkbook((workbook, styles) -> {
            Sheet summarySheet = workbook.createSheet("Poll Summary");
            int rowIdx = writeMetadataHeader(summarySheet, styles, "DecisionHub - Poll Results Report", generatedBy);

            if (report != null) {
                String winners = report.winnerOptionIds() == null || report.winnerOptionIds().isEmpty()
                        ? "None"
                        : report.winnerOptionIds().stream().map(String::valueOf).collect(Collectors.joining(", "));
                rowIdx = writeHeaderRow(summarySheet, styles, rowIdx, "Metric", "Value");
                rowIdx = writeKeyValueRow(summarySheet, styles, rowIdx, "Decision ID", report.decisionId());
                rowIdx = writeKeyValueRow(summarySheet, styles, rowIdx, "Decision Title", str(report.decisionTitle()));
                rowIdx = writeKeyValueRow(summarySheet, styles, rowIdx, "Poll Type", str(report.pollType()));
                rowIdx = writeKeyValueRow(summarySheet, styles, rowIdx, "Total Ballots", report.totalBallots());
                rowIdx = writeKeyValueRow(summarySheet, styles, rowIdx, "Total Selections", report.totalSelections());
                writeKeyValueRow(summarySheet, styles, rowIdx, "Winner Option IDs", winners);
            } else {
                writeEmptyRow(summarySheet, styles, rowIdx, "Poll results are not available.");
            }
            autoSizeColumns(summarySheet, 2);

            Sheet optionsSheet = workbook.createSheet("Option Results");
            int optRow = writeHeaderRow(optionsSheet, styles, 0,
                    "Option ID", "Option Title", "Vote Count", "Vote Percentage (%)", "Average Rating");
            List<PollResultDtos.OptionResult> options = report != null && report.optionResults() != null
                    ? report.optionResults()
                    : List.of();
            if (options.isEmpty()) {
                writeEmptyRow(optionsSheet, styles, optRow, "No poll options or votes found.");
            } else {
                for (PollResultDtos.OptionResult option : options) {
                    Row row = optionsSheet.createRow(optRow++);
                    setCellValue(row.createCell(0), option.optionId(), styles.body());
                    setCellValue(row.createCell(1), str(option.optionTitle()), styles.body());
                    setCellValue(row.createCell(2), option.voteCount(), styles.body());
                    setCellValue(row.createCell(3), option.votePercentage(), styles.decimal());
                    setCellValue(row.createCell(4), option.averageRating(), styles.decimal());
                }
            }
            autoSizeColumns(optionsSheet, 5);
        });
    }

    public byte[] exportVotingAnalyticsReport(
            VotingAnalyticsResponseDto report,
            Long decisionId,
            String generatedBy
    ) {
        return renderWorkbook((workbook, styles) -> {
            Sheet summarySheet = workbook.createSheet("Voting Summary");
            int rowIdx = writeMetadataHeader(summarySheet, styles, "DecisionHub - Voting Analytics Report", generatedBy);

            if (report != null) {
                rowIdx = writeHeaderRow(summarySheet, styles, rowIdx, "Metric", "Value");
                rowIdx = writeKeyValueRow(summarySheet, styles, rowIdx, "Scope",
                        decisionId != null ? "Decision ID " + decisionId : "All Accessible Decisions");
                rowIdx = writeKeyValueRow(summarySheet, styles, rowIdx, "Total Ballots", report.totalBallots());
                rowIdx = writeKeyValueRow(summarySheet, styles, rowIdx, "Total Selections", report.totalSelections());
                rowIdx = writeKeyValueRow(summarySheet, styles, rowIdx,
                        "Decisions with Voting Activity", report.decisionsWithVotingActivity());

                rowIdx++;
                writeBreakdownBlock(summarySheet, styles, rowIdx, "Poll Type", report.byPollType());
            } else {
                writeEmptyRow(summarySheet, styles, rowIdx, "Voting analytics data is not available.");
            }
            autoSizeColumns(summarySheet, 2);

            Sheet distSheet = workbook.createSheet("Option Distributions");
            int distRow = writeHeaderRow(distSheet, styles, 0,
                    "Option ID", "Option Title", "Vote Count", "Percentage (%)", "Average Rating");
            List<OptionVoteAnalyticsDto> distributions = report != null && report.optionDistributions() != null
                    ? report.optionDistributions()
                    : List.of();
            if (distributions.isEmpty()) {
                writeEmptyRow(distSheet, styles, distRow, decisionId != null
                        ? "No option distribution records found for this decision."
                        : "Select a specific decisionId query parameter or ensure voting activity exists.");
            } else {
                for (OptionVoteAnalyticsDto opt : distributions) {
                    Row row = distSheet.createRow(distRow++);
                    setCellValue(row.createCell(0), opt.optionId(), styles.body());
                    setCellValue(row.createCell(1), str(opt.title()), styles.body());
                    setCellValue(row.createCell(2), opt.voteCount(), styles.body());
                    setCellValue(row.createCell(3), opt.percentage(), styles.decimal());
                    setCellValue(row.createCell(4), opt.averageRating(), styles.decimal());
                }
            }
            autoSizeColumns(distSheet, 5);
        });
    }

    public byte[] exportCommunityReport(CommunityReportResponseDto report, String generatedBy) {
        return renderWorkbook((workbook, styles) -> {
            Sheet summarySheet = workbook.createSheet("Community Summary");
            int rowIdx = writeMetadataHeader(summarySheet, styles, "DecisionHub - Community Report", generatedBy);

            CommunityAnalyticsResponseDto summary = report != null ? report.summary() : null;
            if (summary != null) {
                rowIdx = writeHeaderRow(summarySheet, styles, rowIdx, "Metric", "Value");
                rowIdx = writeKeyValueRow(summarySheet, styles, rowIdx, "Total Communities", summary.totalCommunities());
                rowIdx = writeKeyValueRow(summarySheet, styles, rowIdx, "Total Memberships", summary.totalMemberships());

                rowIdx++;
                rowIdx = writeBreakdownBlock(summarySheet, styles, rowIdx, "Role", summary.byRole());
                rowIdx++;
                rowIdx = writeBreakdownBlock(summarySheet, styles, rowIdx, "Membership Status", summary.byStatus());
                rowIdx++;

                rowIdx = writeHeaderRow(summarySheet, styles, rowIdx, "Top Community ID", "Community Name", "Member Count");
                List<TopCommunityDto> topCommunities = summary.mostActiveCommunities() != null
                        ? summary.mostActiveCommunities()
                        : List.of();
                if (topCommunities.isEmpty()) {
                    writeEmptyRow(summarySheet, styles, rowIdx, "No active community ranking data available.");
                } else {
                    for (TopCommunityDto top : topCommunities) {
                        Row row = summarySheet.createRow(rowIdx++);
                        setCellValue(row.createCell(0), top.communityId(), styles.body());
                        setCellValue(row.createCell(1), str(top.communityName()), styles.body());
                        setCellValue(row.createCell(2), top.memberCount(), styles.body());
                    }
                }
            } else {
                writeEmptyRow(summarySheet, styles, rowIdx, "Community summary is not available.");
            }
            autoSizeColumns(summarySheet, 3);

            Sheet listSheet = workbook.createSheet("Communities");
            int listRow = writeHeaderRow(listSheet, styles, 0,
                    "ID", "Name", "Description", "Creator Name", "Member Count", "Decision Count", "Created At");
            List<CommunityDtos.CommunityResponse> communities = report != null && report.communities() != null
                    ? report.communities()
                    : List.of();
            if (communities.isEmpty()) {
                writeEmptyRow(listSheet, styles, listRow, "No communities found.");
            } else {
                for (CommunityDtos.CommunityResponse c : communities) {
                    Row row = listSheet.createRow(listRow++);
                    setCellValue(row.createCell(0), c.id(), styles.body());
                    setCellValue(row.createCell(1), str(c.name()), styles.body());
                    setCellValue(row.createCell(2), str(c.description()), styles.body());
                    setCellValue(row.createCell(3), str(c.creatorName()), styles.body());
                    setCellValue(row.createCell(4), c.memberCount(), styles.body());
                    setCellValue(row.createCell(5), c.decisionCount(), styles.body());
                    setCellValue(row.createCell(6), formatDateTime(c.createdAt()), styles.body());
                }
            }
            autoSizeColumns(listSheet, 7);
        });
    }

    private byte[] renderWorkbook(WorkbookPopulator populator) {
        try (XSSFWorkbook workbook = new XSSFWorkbook();
             ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            SheetStyles styles = createStyles(workbook);
            populator.populate(workbook, styles);
            workbook.write(out);
            return out.toByteArray();
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to generate Excel report: " + ex.getMessage(), ex);
        }
    }

    private SheetStyles createStyles(Workbook workbook) {
        Font titleFont = workbook.createFont();
        titleFont.setBold(true);
        titleFont.setFontHeightInPoints((short) 13);
        CellStyle titleStyle = workbook.createCellStyle();
        titleStyle.setFont(titleFont);

        Font headerFont = workbook.createFont();
        headerFont.setBold(true);
        headerFont.setColor(IndexedColors.WHITE.getIndex());
        CellStyle headerStyle = workbook.createCellStyle();
        headerStyle.setFont(headerFont);
        headerStyle.setFillForegroundColor(IndexedColors.DARK_BLUE.getIndex());
        headerStyle.setFillPattern(FillPatternType.SOLID_FOREGROUND);
        applyBorders(headerStyle);

        CellStyle bodyStyle = workbook.createCellStyle();
        applyBorders(bodyStyle);

        CellStyle decimalStyle = workbook.createCellStyle();
        applyBorders(decimalStyle);
        decimalStyle.setDataFormat(workbook.createDataFormat().getFormat("0.00"));

        return new SheetStyles(titleStyle, headerStyle, bodyStyle, decimalStyle);
    }

    private void applyBorders(CellStyle style) {
        style.setBorderTop(BorderStyle.THIN);
        style.setBorderBottom(BorderStyle.THIN);
        style.setBorderLeft(BorderStyle.THIN);
        style.setBorderRight(BorderStyle.THIN);
    }

    private int writeMetadataHeader(Sheet sheet, SheetStyles styles, String title, String generatedBy) {
        Row titleRow = sheet.createRow(0);
        Cell titleCell = titleRow.createCell(0);
        titleCell.setCellValue(title);
        titleCell.setCellStyle(styles.title());

        String userLabel = (generatedBy == null || generatedBy.isBlank()) ? "Authenticated User" : generatedBy;
        Row metaRow = sheet.createRow(1);
        metaRow.createCell(0).setCellValue("Generated: " + LocalDateTime.now().format(TIMESTAMP_FORMAT));
        metaRow.createCell(1).setCellValue("Requested by: " + userLabel);
        return 3;
    }

    private int writeHeaderRow(Sheet sheet, SheetStyles styles, int rowIdx, String... headers) {
        Row row = sheet.createRow(rowIdx++);
        for (int i = 0; i < headers.length; i++) {
            Cell cell = row.createCell(i);
            cell.setCellValue(headers[i]);
            cell.setCellStyle(styles.header());
        }
        return rowIdx;
    }

    private int writeKeyValueRow(Sheet sheet, SheetStyles styles, int rowIdx, String key, Object value) {
        Row row = sheet.createRow(rowIdx++);
        setCellValue(row.createCell(0), key, styles.body());
        setCellValue(row.createCell(1), value, styles.body());
        return rowIdx;
    }

    private int writeBreakdownBlock(
            Sheet sheet,
            SheetStyles styles,
            int rowIdx,
            String keyHeader,
            Map<String, Long> data
    ) {
        rowIdx = writeHeaderRow(sheet, styles, rowIdx, keyHeader, "Count");
        if (data == null || data.isEmpty()) {
            return writeEmptyRow(sheet, styles, rowIdx, "No breakdown data available.");
        }
        for (Map.Entry<String, Long> entry : data.entrySet()) {
            rowIdx = writeKeyValueRow(sheet, styles, rowIdx, str(entry.getKey()), entry.getValue());
        }
        return rowIdx;
    }

    private int writeEmptyRow(Sheet sheet, SheetStyles styles, int rowIdx, String message) {
        Row row = sheet.createRow(rowIdx++);
        setCellValue(row.createCell(0), message, styles.body());
        return rowIdx;
    }

    private void setCellValue(Cell cell, Object value, CellStyle style) {
        cell.setCellStyle(style);
        if (value == null) {
            cell.setCellValue("-");
        } else if (value instanceof Number number) {
            cell.setCellValue(number.doubleValue());
        } else {
            cell.setCellValue(String.valueOf(value));
        }
    }

    private void autoSizeColumns(Sheet sheet, int columnCount) {
        for (int i = 0; i < columnCount; i++) {
            sheet.autoSizeColumn(i);
            if (sheet.getColumnWidth(i) > MAX_COLUMN_WIDTH) {
                sheet.setColumnWidth(i, MAX_COLUMN_WIDTH);
            }
        }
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
}
