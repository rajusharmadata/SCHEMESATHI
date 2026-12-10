package com.schemesathi.rag;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.ai.document.Document;

/** Tells the user which document and page an answer came from. */
public record SourceReference(UUID schemeId, String schemeName, String fileName, int page, String excerpt) {

    private static final int EXCERPT_LENGTH = 200;

    /** Builds one source per document page, even if several chunks came from the same page. */
    public static List<SourceReference> fromChunks(List<Document> chunks) {
        Map<String, SourceReference> unique = new LinkedHashMap<>();
        for (Document chunk : chunks) {
            Map<String, Object> labels = chunk.getMetadata();
            int page = ((Number) labels.get(ChunkMetadata.PAGE)).intValue();
            String key = labels.get(ChunkMetadata.DOCUMENT_ID) + ":" + page;

            unique.putIfAbsent(key, new SourceReference(
                    UUID.fromString(String.valueOf(labels.get(ChunkMetadata.SCHEME_ID))),
                    String.valueOf(labels.get(ChunkMetadata.SCHEME_NAME)),
                    String.valueOf(labels.get(ChunkMetadata.FILE_NAME)),
                    page,
                    shorten(chunk.getText())));
        }
        return List.copyOf(unique.values());
    }

    private static String shorten(String text) {
        if (text == null) {
            return "";
        }
        return text.length() <= EXCERPT_LENGTH ? text : text.substring(0, EXCERPT_LENGTH) + "...";
    }
}
