package com.schemesathi.rag;

import java.util.ArrayList;
import java.util.List;

/**
 * Cuts a long text into small overlapping pieces ("chunks").
 *
 * Why? The AI can only read a limited amount of text, and searching works best on
 * small, focused pieces. Neighbouring chunks share a little text (the "overlap") so a
 * sentence that falls on the border is still complete in at least one chunk.
 *
 * Plain Java on purpose: no Spring, so it is easy to read and to test.
 */
public class TextChunker {

    // '\u0964' is the Hindi full stop, the danda.
    private static final String SENTENCE_ENDINGS = ".!?\u0964";

    private final int chunkSize;
    private final int overlap;

    public TextChunker(int chunkSize, int overlap) {
        if (chunkSize <= 0 || overlap < 0 || overlap >= chunkSize / 2) {
            throw new IllegalArgumentException(
                    "Chunk size must be positive and the overlap must be less than half of it.");
        }
        this.chunkSize = chunkSize;
        this.overlap = overlap;
    }

    public List<String> split(String text) {
        if (text == null) {
            return List.of();
        }
        String clean = text.replaceAll("\\s+", " ").trim();

        List<String> chunks = new ArrayList<>();
        int start = 0;
        while (start < clean.length()) {
            int end = Math.min(start + chunkSize, clean.length());
            boolean isLastChunk = end == clean.length();
            if (!isLastChunk) {
                end = moveBackToNaturalBreak(clean, start, end);
            }

            String chunk = clean.substring(start, end).trim();
            if (!chunk.isEmpty()) {
                chunks.add(chunk);
            }
            if (isLastChunk) {
                break;
            }
            start = end - overlap; // step back a little so neighbours share some text
        }
        return chunks;
    }

    /**
     * Prefers to end a chunk at the end of a sentence, then at a space.
     * We never go back more than half a chunk, so chunks do not become tiny.
     */
    private int moveBackToNaturalBreak(String text, int start, int end) {
        int earliest = start + chunkSize / 2;
        for (int i = end - 1; i >= earliest; i--) {
            if (SENTENCE_ENDINGS.indexOf(text.charAt(i)) >= 0) {
                return i + 1;
            }
        }
        for (int i = end - 1; i >= earliest; i--) {
            if (text.charAt(i) == ' ') {
                return i;
            }
        }
        return end;
    }
}
