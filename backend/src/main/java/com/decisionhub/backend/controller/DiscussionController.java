
package com.decisionhub.backend.controller;

import com.decisionhub.backend.dto.CreateDiscussionRequest;
import com.decisionhub.backend.dto.DiscussionCommentRequestDto;
import com.decisionhub.backend.dto.DiscussionCommentResponseDto;
import com.decisionhub.backend.dto.DiscussionResponseDto;
import com.decisionhub.backend.dto.PagedResponseDto;
import com.decisionhub.backend.service.DiscussionService;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
public class DiscussionController {

    private final DiscussionService discussionService;

    public DiscussionController(DiscussionService discussionService) {
        this.discussionService = discussionService;
    }

    private Pageable createPageable(int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 50);

        return PageRequest.of(
                safePage,
                safeSize,
                Sort.by(Sort.Direction.DESC, "createdAt")
        );
    }

    @PostMapping("/decisions/{decisionId}/discussions")
    public ResponseEntity<DiscussionResponseDto> createDiscussion(
            @PathVariable Long decisionId,
            @Valid @RequestBody CreateDiscussionRequest request,
            Authentication authentication) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(discussionService.createDiscussion(
                        decisionId, request, authentication.getName()));
    }

    @GetMapping("/discussions")
    public ResponseEntity<PagedResponseDto<DiscussionResponseDto>> getDiscussions(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            Authentication authentication) {

        return ResponseEntity.ok(
                discussionService.getDiscussions(
                        createPageable(page, size), authentication.getName()));
    }

    @GetMapping("/decisions/{decisionId}/discussions")
    public ResponseEntity<PagedResponseDto<DiscussionResponseDto>> getDiscussionsByDecision(
            @PathVariable Long decisionId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            Authentication authentication) {

        return ResponseEntity.ok(
                discussionService.getDiscussionsByDecision(
                        decisionId, createPageable(page, size), authentication.getName()));
    }

    @GetMapping("/discussions/my")
    public ResponseEntity<PagedResponseDto<DiscussionResponseDto>> getMyDiscussions(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            Authentication authentication) {

        return ResponseEntity.ok(
                discussionService.getMyDiscussions(
                        createPageable(page, size), authentication.getName()));
    }

    @PutMapping("/discussions/{discussionId}")
    public ResponseEntity<DiscussionResponseDto> updateDiscussion(
            @PathVariable Long discussionId,
            @Valid @RequestBody CreateDiscussionRequest request,
            Authentication authentication) {

        return ResponseEntity.ok(
                discussionService.updateDiscussion(
                        discussionId, request, authentication.getName()));
    }

    @DeleteMapping("/discussions/{discussionId}")
    public ResponseEntity<Void> deleteDiscussion(
            @PathVariable Long discussionId,
            Authentication authentication) {

        discussionService.deleteDiscussion(discussionId, authentication.getName());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/discussions/{discussionId}/like")
    public ResponseEntity<DiscussionResponseDto> toggleLike(
            @PathVariable Long discussionId,
            Authentication authentication) {

        return ResponseEntity.ok(
                discussionService.toggleLike(discussionId, authentication.getName()));
    }

    @PostMapping("/discussions/{discussionId}/comments")
    public ResponseEntity<DiscussionCommentResponseDto> createComment(
            @PathVariable Long discussionId,
            @Valid @RequestBody DiscussionCommentRequestDto request,
            Authentication authentication) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(discussionService.createComment(
                        discussionId, request, authentication.getName()));
    }

    @GetMapping("/discussions/{discussionId}/comments")
    public ResponseEntity<PagedResponseDto<DiscussionCommentResponseDto>> getComments(
            @PathVariable Long discussionId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            Authentication authentication) {

        return ResponseEntity.ok(
                discussionService.getComments(
                        discussionId, createPageable(page, size), authentication.getName()));
    }

    @PutMapping("/discussion-comments/{commentId}")
    public ResponseEntity<DiscussionCommentResponseDto> updateComment(
            @PathVariable Long commentId,
            @Valid @RequestBody DiscussionCommentRequestDto request,
            Authentication authentication) {

        return ResponseEntity.ok(
                discussionService.updateComment(
                        commentId, request, authentication.getName()));
    }

    @DeleteMapping("/discussion-comments/{commentId}")
    public ResponseEntity<Void> deleteComment(
            @PathVariable Long commentId,
            Authentication authentication) {

        discussionService.deleteComment(commentId, authentication.getName());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/discussion-comments/{commentId}/replies")
    public ResponseEntity<DiscussionCommentResponseDto> createReply(
            @PathVariable Long commentId,
            @Valid @RequestBody DiscussionCommentRequestDto request,
            Authentication authentication) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(discussionService.createReply(
                        commentId, request, authentication.getName()));
    }

    @GetMapping("/discussion-comments/{commentId}/replies")
    public ResponseEntity<PagedResponseDto<DiscussionCommentResponseDto>> getReplies(
            @PathVariable Long commentId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            Authentication authentication) {

        return ResponseEntity.ok(
                discussionService.getReplies(
                        commentId, createPageable(page, size), authentication.getName()));
    }
}
