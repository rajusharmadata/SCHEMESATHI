package com.schemesathi.chat.service;

import com.schemesathi.chat.dto.Answer;
import com.schemesathi.chat.dto.EligibilityInput;
import com.schemesathi.common.exception.BadRequestException;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

/**
 * "Which schemes can I get?" Instead of hard-coding eligibility rules for every scheme
 * (which would go out of date), we turn the form into a normal question and let the RAG
 * pipeline answer it from the official documents.
 */
@Service
@RequiredArgsConstructor
public class EligibilityService {

    private static final int MAX_AGE = 120;
    private static final int MAX_TEXT_LENGTH = 100;

    private final ChatService chatService;

    public Answer check(UUID userId, EligibilityInput input) {
        validate(input);
        return chatService.ask(userId, null, buildQuestion(input));
    }

    static String buildQuestion(EligibilityInput input) {
        return ("I am %d years old, I work as %s, I live in %s and my family's income is Rs. %d per year. "
                + "Which government schemes can I apply for? "
                + "For each scheme, tell me the benefit and the main conditions.")
                .formatted(input.age(), input.occupation().trim(), input.state().trim(), input.annualIncome());
    }

    private static void validate(EligibilityInput input) {
        if (input.age() < 0 || input.age() > MAX_AGE) {
            throw new BadRequestException("Please enter a valid age.");
        }
        if (input.annualIncome() < 0) {
            throw new BadRequestException("Income cannot be negative.");
        }
        requireShortText(input.state(), "state");
        requireShortText(input.occupation(), "occupation");
    }

    private static void requireShortText(String value, String fieldName) {
        if (!StringUtils.hasText(value) || value.trim().length() > MAX_TEXT_LENGTH) {
            throw new BadRequestException("Please enter your " + fieldName + " (up to " + MAX_TEXT_LENGTH + " characters).");
        }
    }
}
