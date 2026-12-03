
package com.decisionhub.backend.repository;

import com.decisionhub.backend.entity.DiscussionComment;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DiscussionCommentRepository
        extends JpaRepository<DiscussionComment, Long> {

    Page<DiscussionComment> findByDiscussionIdAndParentCommentIsNull(
            Long discussionId,
            Pageable pageable
    );

    Page<DiscussionComment> findByParentCommentId(
            Long parentCommentId,
            Pageable pageable
    );

    long countByDiscussionId(Long discussionId);

    long countByDiscussionIdAndParentCommentIsNull(Long discussionId);

    long countByParentCommentId(Long parentCommentId);

    long countByUserId(Long userId);
    long countByUserIdAndDeletedFalse(Long userId);

    // Count only non-deleted comments for a discussion
    long countByDiscussionIdAndDeletedFalse(Long discussionId);

    // Count only non-deleted replies for a parent comment
    long countByParentCommentIdAndDeletedFalse(Long parentCommentId);

    List<DiscussionComment> findByDiscussionIdAndParentCommentIsNull(
            Long discussionId
    );

    // Analytics: count all non-deleted discussion comments
    long countByDeletedFalse();

    // Analytics: count all non-deleted discussion replies
    long countByDeletedFalseAndParentCommentIsNotNull();

    // Analytics: daily count of non-deleted discussion comments
    @Query("SELECT FUNCTION('DATE', c.createdAt), COUNT(c) " +
           "FROM DiscussionComment c " +
           "WHERE c.deleted = false " +
           "GROUP BY FUNCTION('DATE', c.createdAt) " +
           "ORDER BY FUNCTION('DATE', c.createdAt) ASC")
    List<Object[]> countDiscussionCommentsDaily();
    // Analytics: find decisions with the most active discussion comments
@Query("SELECT dc.discussion.decision.id, " +
       "dc.discussion.decision.title, COUNT(dc) " +
       "FROM DiscussionComment dc " +
       "WHERE dc.deleted = false " +
       "AND dc.discussion.deleted = false " +
       "GROUP BY dc.discussion.decision.id, dc.discussion.decision.title " +
       "ORDER BY COUNT(dc) DESC")
List<Object[]> findTopDiscussedDecisions(Pageable pageable);
}
