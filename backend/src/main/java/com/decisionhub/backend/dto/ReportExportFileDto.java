package com.decisionhub.backend.dto;

/**
 * Generated binary report file payload and HTTP response metadata.
 */
public record ReportExportFileDto(
        byte[] content,
        String filename,
        String contentType
) {
}
