package com.decisionhub.backend.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;


/**
 * Entity representing a registered user in DecisionHub.
 */
@Entity
@Table(
    name = "users",
    uniqueConstraints = {
        @UniqueConstraint(name = "uk_users_email", columnNames = "email")
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User extends BaseEntity {

    @Column(name = "full_name", nullable = false, length = 100)
    private String fullName;

    @Column(name = "email", nullable = false, unique = true, length = 100)
    private String email;

    @Column(name = "password", nullable = false, length = 255)
    private String password;

    @Enumerated(EnumType.STRING)
    @Column(name = "role", nullable = false, length = 30)
    @Builder.Default
    private UserRole role = UserRole.ROLE_USER;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    @Builder.Default
    private AccountStatus status = AccountStatus.ACTIVE;
        // Profile information
    @Column(name = "bio", length = 500)
    private String bio;

    // Account preferences
    @Column(name = "language", length = 30)
    @Builder.Default
    private String language = "English";

    // Notification preferences
    @Column(name = "voting_reminders")
    @Builder.Default
    private Boolean votingReminders = true;

    @Column(name = "comment_notifications")
    @Builder.Default
    private Boolean commentNotifications = true;

    @Column(name = "deadline_reminders")
    @Builder.Default
    private Boolean deadlineReminders = true;

    @Column(name = "result_notifications")
    @Builder.Default
    private Boolean resultNotifications = false;

    // Privacy preferences
    @Column(name = "profile_visible")
    @Builder.Default
    private Boolean profileVisible = true;

    @Column(name = "votes_public")
    @Builder.Default
    private Boolean votesPublic = false;

    @Column(name = "find_by_email")
    @Builder.Default
    private Boolean findByEmail = true;
}

