
package com.decisionhub.backend.entity;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.ForeignKey;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.ArrayList;
import java.util.List;

/**
 * Entity representing a comment or threaded reply on a discussion.
 */
@Entity
@Table(
    name = "discussion_comments",
    indexes = {
        @Index(name = "idx_discussion_comments_discussion", columnList = "discussion_id"),
        @Index(name = "idx_discussion_comments_user", columnList = "user_id"),
        @Index(name = "idx_discussion_comments_parent", columnList = "parent_comment_id")
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DiscussionComment extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
        name = "discussion_id",
        nullable = false,
        foreignKey = @ForeignKey(name = "fk_discussion_comments_discussion")
    )
    private Discussion discussion;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
        name = "user_id",
        nullable = false,
        foreignKey = @ForeignKey(name = "fk_discussion_comments_user")
    )
    private User user;

    @Column(name = "content", nullable = false, columnDefinition = "TEXT")
    private String content;

    @Builder.Default
    @Column(name = "is_deleted", nullable = false)
    private boolean deleted = false;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
        name = "parent_comment_id",
        foreignKey = @ForeignKey(name = "fk_discussion_comments_parent")
    )
    private DiscussionComment parentComment;

    @OneToMany(
        mappedBy = "parentComment",
        cascade = CascadeType.ALL,
        orphanRemoval = true
    )
    @Builder.Default
    private List<DiscussionComment> replies = new ArrayList<>();
}
