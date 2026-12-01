
package com.decisionhub.backend.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.ForeignKey;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Entity representing a user's like on a discussion.
 * Each user can like a discussion only once.
 */
@Entity
@Table(
    name = "discussion_likes",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_discussion_likes_user",
            columnNames = {"discussion_id", "user_id"}
        )
    },
    indexes = {
        @Index(name = "idx_discussion_likes_discussion", columnList = "discussion_id"),
        @Index(name = "idx_discussion_likes_user", columnList = "user_id")
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DiscussionLike extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
        name = "discussion_id",
        nullable = false,
        foreignKey = @ForeignKey(name = "fk_discussion_likes_discussion")
    )
    private Discussion discussion;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
        name = "user_id",
        nullable = false,
        foreignKey = @ForeignKey(name = "fk_discussion_likes_user")
    )
    private User user;
}
