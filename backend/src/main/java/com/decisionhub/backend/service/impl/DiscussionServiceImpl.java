
package com.decisionhub.backend.service.impl;

import com.decisionhub.backend.dto.CreateDiscussionRequest;
import com.decisionhub.backend.dto.DiscussionCommentRequestDto;
import com.decisionhub.backend.dto.DiscussionCommentResponseDto;
import com.decisionhub.backend.dto.DiscussionResponseDto;
import com.decisionhub.backend.dto.PagedResponseDto;
import com.decisionhub.backend.entity.*;
import com.decisionhub.backend.exception.BadRequestException;
import com.decisionhub.backend.exception.ForbiddenException;
import com.decisionhub.backend.exception.ResourceNotFoundException;
import com.decisionhub.backend.exception.UnauthorizedException;
import com.decisionhub.backend.repository.*;
import com.decisionhub.backend.service.DiscussionService;
import com.decisionhub.backend.service.NotificationService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class DiscussionServiceImpl implements DiscussionService {

    private final DiscussionRepository discussionRepository;
    private final DiscussionLikeRepository likeRepository;
    private final DiscussionCommentRepository commentRepository;
    private final DecisionRepository decisionRepository;
    private final UserRepository userRepository;
    private final CommunityMemberRepository communityMemberRepository;
    private final NotificationService notificationService;

    public DiscussionServiceImpl(
            DiscussionRepository discussionRepository,
            DiscussionLikeRepository likeRepository,
            DiscussionCommentRepository commentRepository,
            DecisionRepository decisionRepository,
            UserRepository userRepository,
            CommunityMemberRepository communityMemberRepository,
            NotificationService notificationService) {
        this.discussionRepository = discussionRepository;
        this.likeRepository = likeRepository;
        this.commentRepository = commentRepository;
        this.decisionRepository = decisionRepository;
        this.userRepository = userRepository;
        this.communityMemberRepository = communityMemberRepository;
        this.notificationService = notificationService;
    }

    // =========================================================
    // Discussion Posts
    // =========================================================

    @Override
    public DiscussionResponseDto createDiscussion(
            Long decisionId,
            CreateDiscussionRequest request,
            String userEmail) {

        User user = getAuthenticatedUser(userEmail);
        Decision decision = findDecisionOrThrow(decisionId);

        validateDecisionAccess(decision, user);

        Discussion discussion = Discussion.builder()
                .author(user)
                .decision(decision)
                .title(validateText(request.title(), "Discussion title"))
                .body(validateText(request.body(), "Discussion content"))
                .deleted(false)
                .build();

        return toDiscussionDto(discussionRepository.save(discussion), user);
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponseDto<DiscussionResponseDto> getDiscussions(
            Pageable pageable,
            String userEmail) {

        User user = getAuthenticatedUser(userEmail);

        Page<DiscussionResponseDto> page = discussionRepository
                .findByDeletedFalse(pageable)
                .map(discussion -> toDiscussionDtoIfAccessible(discussion, user));

        return PagedResponseDto.from(page);
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponseDto<DiscussionResponseDto> getDiscussionsByDecision(
            Long decisionId,
            Pageable pageable,
            String userEmail) {

        User user = getAuthenticatedUser(userEmail);
        Decision decision = findDecisionOrThrow(decisionId);

        validateDecisionAccess(decision, user);

        Page<DiscussionResponseDto> page = discussionRepository
                .findByDecisionIdAndDeletedFalse(decisionId, pageable)
                .map(discussion -> toDiscussionDto(discussion, user));

        return PagedResponseDto.from(page);
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponseDto<DiscussionResponseDto> getMyDiscussions(
            Pageable pageable,
            String userEmail) {

        User user = getAuthenticatedUser(userEmail);

        Page<DiscussionResponseDto> page = discussionRepository
                .findByAuthorIdAndDeletedFalse(user.getId(), pageable)
                .map(discussion -> toDiscussionDto(discussion, user));

        return PagedResponseDto.from(page);
    }

    @Override
    public DiscussionResponseDto updateDiscussion(
            Long discussionId,
            CreateDiscussionRequest request,
            String userEmail) {

        User user = getAuthenticatedUser(userEmail);
        Discussion discussion = findDiscussionOrThrow(discussionId);

        validateDiscussionAccess(discussion, user);

        if (!discussion.getAuthor().getId().equals(user.getId())) {
            throw new ForbiddenException("Only the discussion author can update this discussion.");
        }

        discussion.setTitle(validateText(request.title(), "Discussion title"));
        discussion.setBody(validateText(request.body(), "Discussion content"));

        return toDiscussionDto(discussionRepository.save(discussion), user);
    }

    @Override
    public void deleteDiscussion(Long discussionId, String userEmail) {

        User user = getAuthenticatedUser(userEmail);
        Discussion discussion = findDiscussionOrThrow(discussionId);

        validateDiscussionAccess(discussion, user);

        boolean isAuthor = discussion.getAuthor().getId().equals(user.getId());

        if (!isAuthor && !isGlobalAdmin(user)
                && !isCommunityModerator(discussion.getDecision().getCommunity(), user)) {
            throw new ForbiddenException("You do not have permission to delete this discussion.");
        }

        discussion.setDeleted(true);
        discussionRepository.save(discussion);
    }

    @Override
    public DiscussionResponseDto toggleLike(Long discussionId, String userEmail) {

        User user = getAuthenticatedUser(userEmail);
        Discussion discussion = findDiscussionOrThrow(discussionId);

        validateDiscussionAccess(discussion, user);

        var existingLike = likeRepository.findByDiscussionIdAndUserId(
                discussionId, user.getId());

        if (existingLike.isPresent()) {
            likeRepository.delete(existingLike.get());
        } else {
            DiscussionLike like = DiscussionLike.builder()
                    .discussion(discussion)
                    .user(user)
                    .build();

            likeRepository.save(like);
        }

        return toDiscussionDto(discussion, user);
    }

    // =========================================================
    // Discussion Comments
    // =========================================================

    @Override
    public DiscussionCommentResponseDto createComment(
            Long discussionId,
            DiscussionCommentRequestDto request,
            String userEmail) {

        User user = getAuthenticatedUser(userEmail);
        Discussion discussion = findDiscussionOrThrow(discussionId);

        validateDiscussionAccess(discussion, user);

        DiscussionComment comment = DiscussionComment.builder()
                .discussion(discussion)
                .user(user)
                .content(validateText(request.content(), "Comment"))
                .deleted(false)
                .build();

        DiscussionComment saved = commentRepository.save(comment);

        if (!discussion.getAuthor().getId().equals(user.getId())) {
            notificationService.createNotification(
                    discussion.getAuthor(),
                    NotificationType.COMMENT_RECEIVED,
                    user.getFullName() + " commented on your discussion \"" +
                            discussion.getTitle() + "\".",
                    discussion.getId()
            );
        }

        return toCommentDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponseDto<DiscussionCommentResponseDto> getComments(
            Long discussionId,
            Pageable pageable,
            String userEmail) {

        User user = getAuthenticatedUser(userEmail);
        Discussion discussion = findDiscussionOrThrow(discussionId);

        validateDiscussionAccess(discussion, user);

        Page<DiscussionCommentResponseDto> page = commentRepository
                .findByDiscussionIdAndParentCommentIsNull(discussionId, pageable)
                .map(this::toCommentDto);

        return PagedResponseDto.from(page);
    }

    @Override
    public DiscussionCommentResponseDto updateComment(
            Long commentId,
            DiscussionCommentRequestDto request,
            String userEmail) {

        User user = getAuthenticatedUser(userEmail);
        DiscussionComment comment = findCommentOrThrow(commentId);

        validateDiscussionAccess(comment.getDiscussion(), user);

        if (!comment.getUser().getId().equals(user.getId())) {
            throw new ForbiddenException("Only the comment author can update this comment.");
        }

        if (comment.isDeleted()) {
            throw new BadRequestException("Deleted comments cannot be updated.");
        }

        comment.setContent(validateText(request.content(), "Comment"));

        return toCommentDto(commentRepository.save(comment));
    }

    @Override
    public void deleteComment(Long commentId, String userEmail) {

        User user = getAuthenticatedUser(userEmail);
        DiscussionComment comment = findCommentOrThrow(commentId);

        validateDiscussionAccess(comment.getDiscussion(), user);

        boolean isAuthor = comment.getUser().getId().equals(user.getId());
        boolean isAdmin = isGlobalAdmin(user);
        boolean isModerator = isCommunityModerator(
                comment.getDiscussion().getDecision().getCommunity(), user);

        if (!isAuthor && !isAdmin && !isModerator) {
            throw new ForbiddenException("You do not have permission to delete this comment.");
        }

        comment.setDeleted(true);
        comment.setContent("[This comment has been deleted]");
        commentRepository.save(comment);
    }

    @Override
    public DiscussionCommentResponseDto createReply(
            Long commentId,
            DiscussionCommentRequestDto request,
            String userEmail) {

        User user = getAuthenticatedUser(userEmail);
        DiscussionComment parent = findCommentOrThrow(commentId);

        validateDiscussionAccess(parent.getDiscussion(), user);

        if (parent.isDeleted()) {
            throw new BadRequestException("You cannot reply to a deleted comment.");
        }

        DiscussionComment reply = DiscussionComment.builder()
                .discussion(parent.getDiscussion())
                .user(user)
                .parentComment(parent)
                .content(validateText(request.content(), "Reply"))
                .deleted(false)
                .build();

        DiscussionComment saved = commentRepository.save(reply);

        if (!parent.getUser().getId().equals(user.getId())) {
            notificationService.createNotification(
                    parent.getUser(),
                    NotificationType.COMMENT_REPLY,
                    user.getFullName() + " replied to your comment.",
                    parent.getId()
            );
        }

        return toCommentDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponseDto<DiscussionCommentResponseDto> getReplies(
            Long commentId,
            Pageable pageable,
            String userEmail) {

        User user = getAuthenticatedUser(userEmail);
        DiscussionComment parent = findCommentOrThrow(commentId);

        validateDiscussionAccess(parent.getDiscussion(), user);

        Page<DiscussionCommentResponseDto> page = commentRepository
                .findByParentCommentId(commentId, pageable)
                .map(this::toCommentDto);

        return PagedResponseDto.from(page);
    }

    // =========================================================
    // DTO Mapping
    // =========================================================

    private DiscussionResponseDto toDiscussionDtoIfAccessible(
            Discussion discussion, User user) {

        try {
            validateDiscussionAccess(discussion, user);
            return toDiscussionDto(discussion, user);
        } catch (ForbiddenException exception) {
            return null;
        }
    }

    private DiscussionResponseDto toDiscussionDto(
            Discussion discussion, User user) {

        Decision decision = discussion.getDecision();

        return new DiscussionResponseDto(
                discussion.getId(),
                decision.getId(),
                decision.getTitle(),
                String.valueOf(decision.getCategory()),
                discussion.getAuthor().getId(),
                discussion.getAuthor().getFullName(),
                discussion.getTitle(),
                discussion.getBody(),
                likeRepository.countByDiscussionId(discussion.getId()),
                likeRepository.existsByDiscussionIdAndUserId(
                        discussion.getId(), user.getId()),
               commentRepository.countByDiscussionIdAndDeletedFalse(discussion.getId()),
                discussion.getCreatedAt(),
                discussion.getUpdatedAt()
        );
    }

    private DiscussionCommentResponseDto toCommentDto(
            DiscussionComment comment) {

        return new DiscussionCommentResponseDto(
                comment.getId(),
                comment.getDiscussion().getId(),
                comment.getParentComment() != null
                        ? comment.getParentComment().getId() : null,
                comment.getUser().getId(),
                comment.getUser().getFullName(),
                comment.getContent(),
                comment.isDeleted(),
               commentRepository.countByParentCommentIdAndDeletedFalse(comment.getId()),
                comment.getCreatedAt(),
                comment.getUpdatedAt()
        );
    }

    // =========================================================
    // Authentication and Permission Helpers
    // =========================================================

    private User getAuthenticatedUser(String email) {

        if (email == null || email.isBlank()) {
            throw new UnauthorizedException("Authentication required.");
        }

        return userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new ResourceNotFoundException("User", "email", email));
    }

    private Decision findDecisionOrThrow(Long decisionId) {
        return decisionRepository.findById(decisionId)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Decision", "id", decisionId));
    }

    private Discussion findDiscussionOrThrow(Long discussionId) {

        Discussion discussion = discussionRepository.findById(discussionId)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Discussion", "id", discussionId));

        if (discussion.isDeleted()) {
            throw new ResourceNotFoundException("Discussion", "id", discussionId);
        }

        return discussion;
    }

    private DiscussionComment findCommentOrThrow(Long commentId) {
        return commentRepository.findById(commentId)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Discussion comment", "id", commentId));
    }

    private void validateDecisionAccess(Decision decision, User user) {

        if (isGlobalAdmin(user)) {
            return;
        }

        if (decision.getVisibility() == DecisionVisibility.PUBLIC) {
            return;
        }

        if (decision.getCreator().getId().equals(user.getId())) {
            return;
        }

        Community community = decision.getCommunity();

        if (community != null && communityMemberRepository
                .findByCommunityIdAndUserId(community.getId(), user.getId())
                .filter(member -> member.getStatus() == CommunityMembershipStatus.ACTIVE)
                .isPresent()) {
            return;
        }

        throw new ForbiddenException("You do not have permission to access this decision.");
    }

    private void validateDiscussionAccess(Discussion discussion, User user) {
        validateDecisionAccess(discussion.getDecision(), user);
    }

    private boolean isGlobalAdmin(User user) {
        return user.getRole() == UserRole.ROLE_ADMIN;
    }

    private boolean isCommunityModerator(Community community, User user) {

        if (community == null || user == null) {
            return false;
        }

        if (community.getCreator().getId().equals(user.getId())) {
            return true;
        }

        return communityMemberRepository
                .findByCommunityIdAndUserId(community.getId(), user.getId())
                .filter(member -> member.getStatus() == CommunityMembershipStatus.ACTIVE)
                .map(member ->
                        member.getRole() == CommunityMembershipRole.MODERATOR
                                || member.getRole() == CommunityMembershipRole.ADMIN)
                .orElse(false);
    }

    private String validateText(String value, String fieldName) {

        if (value == null || value.isBlank()) {
            throw new BadRequestException(fieldName + " cannot be empty.");
        }

        return value.trim();
    }
}