
package com.decisionhub.backend.repository;

import com.decisionhub.backend.entity.DiscussionLike;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface DiscussionLikeRepository extends JpaRepository<DiscussionLike, Long> {

    Optional<DiscussionLike> findByDiscussionIdAndUserId(
            Long discussionId,
            Long userId
    );

    long countByDiscussionId(Long discussionId);

    boolean existsByDiscussionIdAndUserId(
            Long discussionId,
            Long userId
    );

    void deleteByDiscussionId(Long discussionId);
}
