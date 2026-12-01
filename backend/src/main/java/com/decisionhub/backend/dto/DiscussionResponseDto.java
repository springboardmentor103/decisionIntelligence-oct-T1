
package com.decisionhub.backend.dto;

import java.time.LocalDateTime;

/**
 * Response DTO containing discussion details.
 */
public record DiscussionResponseDto(
        Long id,
        Long decisionId,
        String decisionTitle,
        String category,
        Long authorId,
        String author,
        String title,
        String body,
        long likeCount,
        boolean likedByMe,
        long commentCount,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
