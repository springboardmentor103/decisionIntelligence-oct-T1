

package com.decisionhub.backend.repository;

import com.decisionhub.backend.entity.DiscussionComment;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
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

    // Count only non-deleted comments
    long countByDiscussionIdAndDeletedFalse(Long discussionId);

    // Count only non-deleted replies
    long countByParentCommentIdAndDeletedFalse(Long parentCommentId);
    List<DiscussionComment> findByDiscussionIdAndParentCommentIsNull(
        Long discussionId
);
}
