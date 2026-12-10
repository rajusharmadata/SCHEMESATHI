package com.schemesathi.scheme.entity;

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
@Table(name = "schemes")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED) // JPA needs this; our code uses the public constructor
public class Scheme {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private String name;
    private String category;

    /** null means a national scheme that is available in every state. */
    private String state;

    @Column(columnDefinition = "text")
    private String description;

    private String sourceUrl;

    @CreationTimestamp
    @Column(updatable = false)
    private Instant createdAt;

    public Scheme(String name, String category, String state, String description, String sourceUrl) {
        this.name = name;
        this.category = category;
        this.state = state;
        this.description = description;
        this.sourceUrl = sourceUrl;
    }
}
