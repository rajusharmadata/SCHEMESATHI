package com.schemesathi.saved.entity;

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

/** One bookmark: "this user saved this scheme". */
@Entity
@Table(name = "saved_schemes")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SavedScheme {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID userId;
    private UUID schemeId;

    @CreationTimestamp
    @Column(updatable = false)
    private Instant createdAt;

    public SavedScheme(UUID userId, UUID schemeId) {
        this.userId = userId;
        this.schemeId = schemeId;
    }
}
