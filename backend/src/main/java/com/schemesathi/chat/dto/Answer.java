package com.schemesathi.chat.dto;

import com.schemesathi.rag.SourceReference;
import java.util.List;
import java.util.UUID;

/** What the askQuestion and checkEligibility mutations return. */
public record Answer(UUID sessionId, boolean answered, String text, List<SourceReference> sources) {
}
