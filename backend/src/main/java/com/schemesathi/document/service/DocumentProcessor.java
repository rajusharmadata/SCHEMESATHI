package com.schemesathi.document.service;

import com.schemesathi.config.AsyncConfig;
import com.schemesathi.document.entity.SchemeDocument;
import com.schemesathi.document.repository.SchemeDocumentRepository;
import com.schemesathi.rag.ChunkMetadata;
import com.schemesathi.rag.KnowledgeBase;
import com.schemesathi.rag.TextChunker;
import com.schemesathi.scheme.entity.Scheme;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.document.Document;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;

/**
 * The "I" (indexing) in RAG. Runs in the background after an upload:
 *   PDF -> text per page -> small chunks -> embeddings -> vector store.
 * The admin watches the document's status change from PROCESSING to READY (or FAILED).
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class DocumentProcessor {

    private final PdfTextExtractor pdfTextExtractor;
    private final TextChunker textChunker;
    private final KnowledgeBase knowledgeBase;
    private final SchemeDocumentRepository documents;

    @Async(AsyncConfig.INGESTION_EXECUTOR)
    public void process(UUID documentId, Scheme scheme, String fileName, byte[] pdfBytes) {
        try {
            List<PdfTextExtractor.PageText> pages = pdfTextExtractor.extractPages(pdfBytes);
            if (pages.isEmpty()) {
                fail(documentId, "No readable text found. This looks like a scanned PDF, which is not supported yet.");
                return;
            }

            List<Document> chunks = new ArrayList<>();
            for (PdfTextExtractor.PageText page : pages) {
                for (String piece : textChunker.split(page.text())) {
                    chunks.add(new Document(piece, labelsFor(documentId, scheme, fileName, page.pageNumber())));
                }
            }

            knowledgeBase.store(chunks); // embeddings are created here
            SchemeDocument document = documents.findById(documentId).orElseThrow();
            document.markReady(pages.size(), chunks.size());
            documents.save(document);
            log.info("Document {} is ready: {} pages, {} chunks", documentId, pages.size(), chunks.size());

        } catch (RuntimeException e) {
            log.error("Processing document {} failed", documentId, e);
            knowledgeBase.deleteByDocument(documentId); // do not leave half a document searchable
            fail(documentId, e.getMessage() == null ? "Processing failed." : e.getMessage());
        }
    }

    private static Map<String, Object> labelsFor(UUID documentId, Scheme scheme, String fileName, int page) {
        return Map.of(
                ChunkMetadata.SCHEME_ID, scheme.getId().toString(),
                ChunkMetadata.SCHEME_NAME, scheme.getName(),
                ChunkMetadata.DOCUMENT_ID, documentId.toString(),
                ChunkMetadata.FILE_NAME, fileName,
                ChunkMetadata.PAGE, page);
    }

    private void fail(UUID documentId, String reason) {
        documents.findById(documentId).ifPresent(document -> {
            document.markFailed(reason);
            documents.save(document);
        });
    }
}
