package com.schemesathi.common.exception;


/** The AI provider or the vector search failed. The message is safe to show to the user. */
public class AiServiceException extends RuntimeException {

    public AiServiceException(String message, Throwable cause) {
        super(message, cause);
    }
}
