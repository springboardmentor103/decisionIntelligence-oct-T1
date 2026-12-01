
package com.decisionhub.backend.repository;

import com.decisionhub.backend.entity.Discussion;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface DiscussionRepository extends JpaRepository<Discussion, Long> {

    Page<Discussion> findByDecisionIdAndDeletedFalse(
            Long decisionId,
            Pageable pageable
    );

    Page<Discussion> findByDeletedFalse(Pageable pageable);

    Page<Discussion> findByAuthorIdAndDeletedFalse(
            Long authorId,
            Pageable pageable
    );

    long countByDecisionIdAndDeletedFalse(Long decisionId);

    long countByAuthorIdAndDeletedFalse(Long authorId);
    List<Discussion> findByDecisionId(Long decisionId);
}
