package com.schemesathi.rag;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.schemesathi.common.exception.AiServiceException;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.ai.document.Document;

@ExtendWith(MockitoExtension.class)
class RagServiceTest {

    private static final String QUESTION = "Who can get PM Kisan?";

    @Mock
    private KnowledgeBase knowledgeBase;

    @Mock
    private AnswerGenerator answerGenerator;

    @InjectMocks
    private RagService ragService;

    @Test
    void saysNotFoundWithoutCallingTheAiWhenNothingRelevantIsFound() {
        when(knowledgeBase.search(QUESTION)).thenReturn(List.of());

        RagResult result = ragService.answer(QUESTION);

        assertThat(result.answered()).isFalse();
        assertThat(result.sources()).isEmpty();
        verifyNoInteractions(answerGenerator);
    }

    @Test
    void saysNotFoundWhenTheAiReportsThatTheContextHasNoAnswer() {
        when(knowledgeBase.search(QUESTION)).thenReturn(List.of(chunk("Some unrelated text", 1)));
        when(answerGenerator.generate(eq(QUESTION), anyList())).thenReturn("NOT_FOUND");

        assertThat(ragService.answer(QUESTION).answered()).isFalse();
    }

    @Test
    void returnsTheAnswerTogetherWithItsSources() {
        when(knowledgeBase.search(QUESTION)).thenReturn(List.of(chunk("Farmers get Rs. 6000 per year.", 3)));
        when(answerGenerator.generate(eq(QUESTION), anyList())).thenReturn("  Farmers get Rs. 6000 per year [1].  ");

        RagResult result = ragService.answer(QUESTION);

        assertThat(result.answered()).isTrue();
        assertThat(result.text()).isEqualTo("Farmers get Rs. 6000 per year [1].");
        assertThat(result.sources()).hasSize(1);
        assertThat(result.sources().get(0).page()).isEqualTo(3);
        assertThat(result.sources().get(0).schemeName()).isEqualTo("PM Kisan");
    }

    @Test
    void listsOnePageOnlyOnceEvenIfSeveralChunksCameFromIt() {
        when(knowledgeBase.search(QUESTION)).thenReturn(List.of(chunk("First part.", 2), chunk("Second part.", 2)));
        when(answerGenerator.generate(eq(QUESTION), anyList())).thenReturn("An answer.");

        assertThat(ragService.answer(QUESTION).sources()).hasSize(1);
    }

    @Test
    void turnsAnyAiFailureIntoAFriendlyException() {
        when(knowledgeBase.search(QUESTION)).thenThrow(new RuntimeException("connection reset"));

        assertThatThrownBy(() -> ragService.answer(QUESTION)).isInstanceOf(AiServiceException.class);
    }

    private static Document chunk(String text, int page) {
        return new Document(text, Map.of(
                ChunkMetadata.SCHEME_ID, UUID.randomUUID().toString(),
                ChunkMetadata.SCHEME_NAME, "PM Kisan",
                ChunkMetadata.DOCUMENT_ID, "document-1",
                ChunkMetadata.FILE_NAME, "pm-kisan.pdf",
                ChunkMetadata.PAGE, page));
    }
}
