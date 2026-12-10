package com.schemesathi.chat.repository;

import com.schemesathi.chat.entity.ChatSession;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ChatSessionRepository extends JpaRepository<ChatSession, UUID> {

    List<ChatSession> findByUserIdOrderByUpdatedAtDesc(UUID userId);

    /** Always look up by id AND owner, so one user can never open another user's conversation. */
    Optional<ChatSession> findByIdAndUserId(UUID id, UUID userId);
}
