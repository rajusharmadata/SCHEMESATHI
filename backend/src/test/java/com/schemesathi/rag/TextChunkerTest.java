package com.schemesathi.rag;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.List;
import org.junit.jupiter.api.Test;

class TextChunkerTest {

    private final TextChunker chunker = new TextChunker(200, 40);

    @Test
    void returnsNothingForEmptyOrNullText() {
        assertThat(chunker.split(null)).isEmpty();
        assertThat(chunker.split("   \n\t ")).isEmpty();
    }

    @Test
    void keepsShortTextAsOneChunk() {
        assertThat(chunker.split("PM Kisan gives Rs. 6000 per year.")).containsExactly("PM Kisan gives Rs. 6000 per year.");
    }

    @Test
    void cleansExtraWhitespace() {
        assertThat(chunker.split("Line one.\n\n   Line   two.")).containsExactly("Line one. Line two.");
    }

    @Test
    void splitsLongTextIntoChunksThatNeverExceedTheLimit() {
        List<String> chunks = chunker.split(sentences(40));

        assertThat(chunks).hasSizeGreaterThan(1);
        assertThat(chunks).allSatisfy(chunk -> {
            assertThat(chunk).isNotBlank();
            assertThat(chunk.length()).isLessThanOrEqualTo(200);
        });
    }

    @Test
    void neighbouringChunksShareSomeText() {
        List<String> chunks = chunker.split(sentences(40));

        for (int i = 0; i < chunks.size() - 1; i++) {
            String beginningOfNext = chunks.get(i + 1).substring(0, 15);
            assertThat(chunks.get(i)).contains(beginningOfNext);
        }
    }

    @Test
    void prefersToEndChunksAtTheEndOfASentence() {
        List<String> chunks = chunker.split(sentences(40));

        assertThat(chunks.get(0)).endsWith(".");
    }

    @Test
    void understandsTheHindiFullStop() {
        String hindi = "यह एक योजना है जो किसानों की मदद करती है। ".repeat(15);

        List<String> chunks = chunker.split(hindi);

        assertThat(chunks).hasSizeGreaterThan(1);
        assertThat(chunks.get(0)).endsWith("\u0964");
    }

    @Test
    void rejectsAnOverlapThatIsTooBig() {
        assertThatThrownBy(() -> new TextChunker(200, 100)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new TextChunker(0, 0)).isInstanceOf(IllegalArgumentException.class);
    }

    private static String sentences(int count) {
        StringBuilder text = new StringBuilder();
        for (int i = 1; i <= count; i++) {
            text.append("Sentence number ").append(i).append(" explains one rule of the scheme. ");
        }
        return text.toString();
    }
}
