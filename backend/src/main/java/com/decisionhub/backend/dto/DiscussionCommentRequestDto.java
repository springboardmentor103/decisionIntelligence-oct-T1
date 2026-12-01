
package com.decisionhub.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Request DTO for creating or updating a discussion comment.
 */
public record DiscussionCommentRequestDto(

        @NotBlank(message = "Comment content is required.")
        @Size(max = 5000, message = "Comment must not exceed 5000 characters.")
        String content

) {
}
