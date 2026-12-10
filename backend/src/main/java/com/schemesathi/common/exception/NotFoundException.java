package com.schemesathi.common.exception;


/** Something the user asked for does not exist (or is not theirs). */
public class NotFoundException extends RuntimeException {

    public NotFoundException(String message) {
        super(message);
    }
}
