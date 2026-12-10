package com.schemesathi.common.exception;


/** The user sent something we cannot accept. The message is safe to show to the user. */
public class BadRequestException extends RuntimeException {

    public BadRequestException(String message) {
        super(message);
    }
}
