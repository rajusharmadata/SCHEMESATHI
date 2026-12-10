package com.schemesathi.config;

import com.schemesathi.rag.TextChunker;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Creates the building blocks of the RAG pipeline. */
@Configuration
public class RagConfig {

    @Bean
    public ChatClient chatClient(ChatClient.Builder builder) {
        return builder.build();
    }

    @Bean
    public TextChunker textChunker(AppProperties properties) {
        AppProperties.Rag rag = properties.rag();
        return new TextChunker(rag.chunkSizeChars(), rag.chunkOverlapChars());
    }
}
