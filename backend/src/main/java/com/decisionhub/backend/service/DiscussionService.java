
package com.decisionhub.backend.service;

import com.decisionhub.backend.dto.CreateDiscussionRequest;
import com.decisionhub.backend.dto.DiscussionResponseDto;
import com.decisionhub.backend.dto.DiscussionCommentRequestDto;
import com.decisionhub.backend.dto.DiscussionCommentResponseDto;
import com.decisionhub.backend.dto.PagedResponseDto;
import org.springframework.data.domain.Pageable;

/**
 * Service interface for managing discussion posts, likes, comments, and replies.
 */
public interface DiscussionService {

    DiscussionResponseDto createDiscussion(
            Long decisionId,
            CreateDiscussionRequest request,
            String userEmail
    );

    PagedResponseDto<DiscussionResponseDto> getDiscussions(
            Pageable pageable,
            String userEmail
    );

    PagedResponseDto<DiscussionResponseDto> getDiscussionsByDecision(
            Long decisionId,
            Pageable pageable,
            String userEmail
    );

    PagedResponseDto<DiscussionResponseDto> getMyDiscussions(
            Pageable pageable,
            String userEmail
    );

    DiscussionResponseDto updateDiscussion(
            Long discussionId,
            CreateDiscussionRequest request,
            String userEmail
    );

    void deleteDiscussion(Long discussionId, String userEmail);

    DiscussionResponseDto toggleLike(Long discussionId, String userEmail);

    DiscussionCommentResponseDto createComment(
            Long discussionId,
            DiscussionCommentRequestDto request,
            String userEmail
    );

    PagedResponseDto<DiscussionCommentResponseDto> getComments(
            Long discussionId,
            Pageable pageable,
            String userEmail
    );

    DiscussionCommentResponseDto updateComment(
            Long commentId,
            DiscussionCommentRequestDto request,
            String userEmail
    );

    void deleteComment(Long commentId, String userEmail);

    DiscussionCommentResponseDto createReply(
            Long commentId,
            DiscussionCommentRequestDto request,
            String userEmail
    );

    PagedResponseDto<DiscussionCommentResponseDto> getReplies(
            Long commentId,
            Pageable pageable,
            String userEmail
    );
}
