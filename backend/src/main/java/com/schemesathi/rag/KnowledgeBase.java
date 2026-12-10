package com.schemesathi.rag;

import com.schemesathi.config.AppProperties;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.ai.vectorstore.filter.FilterExpressionBuilder;
import org.springframework.stereotype.Component;

/**
 * The only class that talks to the vector store (pgvector inside PostgreSQL).
 * If we ever switch to another vector database, only this class changes.
 */
@Component
@RequiredArgsConstructor
public class KnowledgeBase {

    private final VectorStore vectorStore;
    private final AppProperties properties;

    /** Saves chunks. Spring AI turns each chunk's text into an embedding automatically. */
    public void store(List<Document> chunks) {
        vectorStore.add(chunks);
    }

    /** Finds the chunks whose meaning is closest to the question. May return an empty list. */
    public List<Document> search(String question) {
        AppProperties.Rag settings = properties.rag();
        SearchRequest request = SearchRequest.builder()
                .query(question)
                .topK(settings.topK())
                .similarityThreshold(settings.minSimilarity())
                .build();

        List<Document> found = vectorStore.similaritySearch(request);
        return found == null ? List.of() : found;
    }

    public void deleteByScheme(UUID schemeId) {
        vectorStore.delete(new FilterExpressionBuilder().eq(ChunkMetadata.SCHEME_ID, schemeId.toString()).build());
    }

    public void deleteByDocument(UUID documentId) {
        vectorStore.delete(new FilterExpressionBuilder().eq(ChunkMetadata.DOCUMENT_ID, documentId.toString()).build());
    }
}
