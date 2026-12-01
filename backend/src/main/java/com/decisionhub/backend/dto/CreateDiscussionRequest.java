
package com.decisionhub.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Request DTO for creating a discussion.
 */
public record CreateDiscussionRequest(

    @NotBlank(message = "Discussion title is required.")
    @Size(max = 200, message = "Discussion title must not exceed 200 characters.")
    String title,

    @NotBlank(message = "Discussion content is required.")
    @Size(max = 5000, message = "Discussion content must not exceed 5000 characters.")
    String body

) {
}
