package com.schemesathi.auth.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

/**
 * A person who can log in. Two kinds exist, and the database enforces the difference:
 *   USER  signs in with Google (googleSubject is set, no password),
 *   ADMIN signs in with email and password (passwordHash is set, no Google id).
 */
@Entity
@Table(name = "users")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private String email;

    @Enumerated(EnumType.STRING)
    private Role role;

    private String googleSubject;
    private String passwordHash;
    private int failedLoginAttempts;
    private Instant lockedUntil;

    @CreationTimestamp
    @Column(updatable = false)
    private Instant createdAt;

    private User(String email, Role role, String googleSubject, String passwordHash) {
        this.email = email;
        this.role = role;
        this.googleSubject = googleSubject;
        this.passwordHash = passwordHash;
    }

    public static User fromGoogle(String email, String googleSubject) {
        return new User(normalizeEmail(email), Role.USER, googleSubject, null);
    }

    public static User admin(String email, String passwordHash) {
        return new User(normalizeEmail(email), Role.ADMIN, null, passwordHash);
    }

    /** Emails are stored trimmed and in lower case. */
    public static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    public boolean isLocked(Instant now) {
        return lockedUntil != null && lockedUntil.isAfter(now);
    }

    /** Counts a wrong password. After {@code maxAttempts} in a row the account is locked for {@code lockFor}. */
    public void recordFailedLogin(Instant now, int maxAttempts, Duration lockFor) {
        failedLoginAttempts++;
        if (failedLoginAttempts >= maxAttempts) {
            lockedUntil = now.plus(lockFor);
            failedLoginAttempts = 0;
        }
    }

    public void recordSuccessfulLogin() {
        failedLoginAttempts = 0;
        lockedUntil = null;
    }
}
