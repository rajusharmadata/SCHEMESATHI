package com.schemesathi.rag;

import com.schemesathi.common.exception.AiServiceException;
import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.document.Document;
import org.springframework.stereotype.Service;

/**
 * The RAG pipeline in three steps:
 *   1. RETRIEVE  - find the document chunks closest to the question.
 *   2. AUGMENT   - put those chunks into the prompt.
 *   3. GENERATE  - let the AI write an answer from them.
 *
 * If step 1 finds nothing, or the AI says the chunks do not contain the answer,
 * we say so honestly instead of guessing.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class RagService {

    private final KnowledgeBase knowledgeBase;
    private final AnswerGenerator answerGenerator;

    public RagResult answer(String question) {
        List<Document> chunks;
        String reply;
        try {
            chunks = knowledgeBase.search(question);
            if (chunks.isEmpty()) {
                return RagResult.notFound(); // no AI call at all: free, fast and cannot hallucinate
            }
            reply = answerGenerator.generate(question, chunks);
        } catch (RuntimeException e) {
            log.error("The RAG pipeline failed", e);
            throw new AiServiceException("The assistant is not available right now. Please try again in a minute.", e);
        }

        if (reply == null || reply.isBlank() || AnswerGenerator.isNotFound(reply)) {
            return RagResult.notFound();
        }
        return new RagResult(reply.trim(), SourceReference.fromChunks(chunks), true);
    }
}
