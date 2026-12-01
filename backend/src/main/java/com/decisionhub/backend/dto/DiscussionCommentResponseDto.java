
package com.decisionhub.backend.dto;

import java.time.LocalDateTime;

/**
 * Response DTO containing discussion comment details.
 */
public record DiscussionCommentResponseDto(
        Long id,
        Long discussionId,
        Long parentCommentId,
        Long authorId,
        String author,
        String body,
        boolean isDeleted,
        long replyCount,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
