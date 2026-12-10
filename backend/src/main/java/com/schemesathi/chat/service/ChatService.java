package com.schemesathi.chat.service;

import com.schemesathi.chat.dto.Answer;
import com.schemesathi.chat.entity.ChatMessage;
import com.schemesathi.chat.entity.ChatSession;
import com.schemesathi.chat.repository.ChatMessageRepository;
import com.schemesathi.chat.repository.ChatSessionRepository;
import com.schemesathi.common.exception.BadRequestException;
import com.schemesathi.common.exception.NotFoundException;
import com.schemesathi.config.AppProperties;
import com.schemesathi.rag.RagResult;
import com.schemesathi.rag.RagService;
import com.schemesathi.unanswered.service.UnansweredQuestionService;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Service
@RequiredArgsConstructor
public class ChatService {

    private static final int TITLE_MAX_LENGTH = 60;

    private final ChatSessionRepository sessions;
    private final ChatMessageRepository messages;
    private final RagService ragService;
    private final UnansweredQuestionService unansweredQuestions;
    private final AppProperties properties;

    /**
     * Answers one question and saves both messages.
     *
     * This method is deliberately NOT @Transactional. The AI call can take many seconds, and a
     * database transaction must never stay open while we wait for another service.
     */
    public Answer ask(UUID userId, UUID sessionId, String rawQuestion) {
        String question = validate(rawQuestion);

        ChatSession session = sessionId == null
                ? sessions.save(new ChatSession(userId, titleFrom(question)))
                : findOwnedSession(sessionId, userId);

        messages.save(ChatMessage.fromUser(session.getId(), question));
        RagResult result = ragService.answer(question);
        messages.save(ChatMessage.fromAssistant(session.getId(), result.text(), result.sources()));

        if (!result.answered()) {
            unansweredQuestions.record(userId, question); // tells admins which document is missing
        }

        session.touch();
        sessions.save(session);
        return new Answer(session.getId(), result.answered(), result.text(), result.sources());
    }

    @Transactional(readOnly = true)
    public List<ChatSession> listSessions(UUID userId) {
        return sessions.findByUserIdOrderByUpdatedAtDesc(userId);
    }

    @Transactional(readOnly = true)
    public List<ChatMessage> listMessages(UUID sessionId, UUID userId) {
        findOwnedSession(sessionId, userId); // throws NOT_FOUND if it is not this user's conversation
        return messages.findBySessionIdOrderByCreatedAtAsc(sessionId);
    }

    @Transactional
    public boolean deleteSession(UUID sessionId, UUID userId) {
        ChatSession session = findOwnedSession(sessionId, userId);
        sessions.delete(session); // the database removes its messages too
        return true;
    }

    private ChatSession findOwnedSession(UUID sessionId, UUID userId) {
        return sessions.findByIdAndUserId(sessionId, userId)
                .orElseThrow(() -> new NotFoundException("Conversation not found."));
    }

    private String validate(String rawQuestion) {
        if (!StringUtils.hasText(rawQuestion)) {
            throw new BadRequestException("Please type a question.");
        }
        String question = rawQuestion.trim();
        int maxLength = properties.rag().maxQuestionLength();
        if (question.length() > maxLength) {
            throw new BadRequestException("Please keep your question under " + maxLength + " characters.");
        }
        return question;
    }

    private static String titleFrom(String question) {
        return question.length() <= TITLE_MAX_LENGTH ? question : question.substring(0, TITLE_MAX_LENGTH) + "...";
    }
}
