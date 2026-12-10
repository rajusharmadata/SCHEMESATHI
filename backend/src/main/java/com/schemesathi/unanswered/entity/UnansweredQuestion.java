package com.schemesathi.unanswered.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

@Entity
@Table(name = "unanswered_questions")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class UnansweredQuestion {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;

    @Column(columnDefinition = "text")
    private String question;

    @CreationTimestamp
    @Column(updatable = false)
    private Instant createdAt;

    public UnansweredQuestion(UUID userId, String question) {
        this.userId = userId;
        this.question = question;
    }
}
