package com.schemesathi.rag;


/**
 * The labels we attach to every chunk (piece of a document) in the vector store.
 * We use these labels to show sources and to delete chunks later.
 */
public final class ChunkMetadata {

    public static final String SCHEME_ID = "schemeId";
    public static final String SCHEME_NAME = "schemeName";
    public static final String DOCUMENT_ID = "documentId";
    public static final String FILE_NAME = "fileName";
    public static final String PAGE = "page";

    private ChunkMetadata() {
    }
}
