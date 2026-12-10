package com.schemesathi.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;

/**
 * Reading a big PDF and creating embeddings takes time. We do it in the background
 * so the admin's upload request returns immediately.
 */
@Configuration
@EnableAsync
public class AsyncConfig {

    public static final String INGESTION_EXECUTOR = "ingestionExecutor";

    @Bean(name = INGESTION_EXECUTOR)
    public ThreadPoolTaskExecutor ingestionExecutor() {
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(2);   // at most 2 PDFs are processed at the same time
        executor.setMaxPoolSize(2);
        executor.setQueueCapacity(20); // up to 20 more wait in line; after that uploads are refused
        executor.setThreadNamePrefix("ingest-");
        return executor;
    }
}
