package com.schemesathi.chat.entity;

import com.schemesathi.rag.SourceReference;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** One message in a conversation, either from the user or from the assistant. */
@Entity
@Table(name = "chat_messages")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ChatMessage {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID sessionId;

    @Enumerated(EnumType.STRING)
    private ChatRole role;

    @Column(columnDefinition = "text")
    private String content;

    /** Stored as JSON in one column, so a message always shows the sources it was written from. */
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private List<SourceReference> sources;

    private Instant createdAt;

    private ChatMessage(UUID sessionId, ChatRole role, String content, List<SourceReference> sources) {
        this.sessionId = sessionId;
        this.role = role;
        this.content = content;
        this.sources = sources;
        this.createdAt = Instant.now();
    }

    public static ChatMessage fromUser(UUID sessionId, String content) {
        return new ChatMessage(sessionId, ChatRole.USER, content, List.of());
    }

    public static ChatMessage fromAssistant(UUID sessionId, String content, List<SourceReference> sources) {
        return new ChatMessage(sessionId, ChatRole.ASSISTANT, content, sources);
    }
}
