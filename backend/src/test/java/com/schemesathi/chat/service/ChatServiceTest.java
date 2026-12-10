package com.schemesathi.chat.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.schemesathi.TestSettings;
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
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

@ExtendWith(MockitoExtension.class)
class ChatServiceTest {

    private static final int MAX_QUESTION_LENGTH = 100;

    private final UUID userId = UUID.randomUUID();

    @Mock
    private ChatSessionRepository sessions;

    @Mock
    private ChatMessageRepository messages;

    @Mock
    private RagService ragService;

    @Mock
    private UnansweredQuestionService unansweredQuestions;

    private ChatService chatService;

    @BeforeEach
    void setUp() {
        AppProperties properties = TestSettings.properties(new AppProperties.Rag(1000, 150, 5, 0.45, MAX_QUESTION_LENGTH));
        chatService = new ChatService(sessions, messages, ragService, unansweredQuestions, properties);
    }

    @Test
    void recordsTheQuestionWhenTheDocumentsHaveNoAnswer() {
        givenNewSessionIsSaved();
        when(ragService.answer("Is there a scheme for weavers?")).thenReturn(RagResult.notFound());

        Answer answer = chatService.ask(userId, null, "  Is there a scheme for weavers?  ");

        assertThat(answer.answered()).isFalse();
        verify(unansweredQuestions).record(userId, "Is there a scheme for weavers?");
    }

    @Test
    void doesNotRecordAQuestionThatWasAnswered() {
        givenNewSessionIsSaved();
        when(ragService.answer("Who gets PM Kisan?")).thenReturn(new RagResult("Farmers.", List.of(), true));

        Answer answer = chatService.ask(userId, null, "Who gets PM Kisan?");

        assertThat(answer.answered()).isTrue();
        assertThat(answer.text()).isEqualTo("Farmers.");
        assertThat(answer.sessionId()).isNotNull();
        verify(unansweredQuestions, never()).record(any(), anyString());
    }

    @Test
    void savesTheUserMessageAndTheAssistantMessage() {
        givenNewSessionIsSaved();
        when(ragService.answer("Hello?")).thenReturn(new RagResult("Hi.", List.of(), true));

        chatService.ask(userId, null, "Hello?");

        verify(messages, org.mockito.Mockito.times(2)).save(any(ChatMessage.class));
    }

    @Test
    void rejectsAnEmptyQuestion() {
        assertThatThrownBy(() -> chatService.ask(userId, null, "   ")).isInstanceOf(BadRequestException.class);
        verifyNoInteractions(ragService);
    }

    @Test
    void rejectsAQuestionThatIsTooLong() {
        String tooLong = "a".repeat(MAX_QUESTION_LENGTH + 1);

        assertThatThrownBy(() -> chatService.ask(userId, null, tooLong)).isInstanceOf(BadRequestException.class);
        verifyNoInteractions(ragService);
    }

    @Test
    void cannotUseSomeoneElsesConversation() {
        UUID otherSessionId = UUID.randomUUID();
        when(sessions.findByIdAndUserId(otherSessionId, userId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> chatService.ask(userId, otherSessionId, "Hello?"))
                .isInstanceOf(NotFoundException.class);
        verifyNoInteractions(ragService);
    }

    /** The database creates the id when a real session is saved. Here we imitate that. */
    private void givenNewSessionIsSaved() {
        when(sessions.save(any(ChatSession.class))).thenAnswer(invocation -> {
            ChatSession session = invocation.getArgument(0);
            if (session.getId() == null) {
                ReflectionTestUtils.setField(session, "id", UUID.randomUUID());
            }
            return session;
        });
    }
}
