package com.schemesathi.chat.dto;

import java.util.UUID;

/** sessionId is null when the user starts a new conversation. */
public record AskQuestionInput(UUID sessionId, String question) {
}
