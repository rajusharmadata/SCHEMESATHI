package com.schemesathi.document.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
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

/** The record of one uploaded PDF and how far its processing got. */
@Entity
@Table(name = "scheme_documents")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SchemeDocument {

    private static final int MAX_ERROR_LENGTH = 500;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID schemeId;
    private String fileName;

    @Enumerated(EnumType.STRING)
    private DocumentStatus status;

    private int pageCount;
    private int chunkCount;
    private String errorMessage;
    private UUID uploadedBy;

    @CreationTimestamp
    @Column(updatable = false)
    private Instant createdAt;

    public SchemeDocument(UUID schemeId, String fileName, UUID uploadedBy) {
        this.schemeId = schemeId;
        this.fileName = fileName;
        this.uploadedBy = uploadedBy;
        this.status = DocumentStatus.PROCESSING;
    }

    public void markReady(int pageCount, int chunkCount) {
        this.status = DocumentStatus.READY;
        this.pageCount = pageCount;
        this.chunkCount = chunkCount;
        this.errorMessage = null;
    }

    public void markFailed(String reason) {
        this.status = DocumentStatus.FAILED;
        this.errorMessage = reason.length() <= MAX_ERROR_LENGTH ? reason : reason.substring(0, MAX_ERROR_LENGTH);
    }
}
