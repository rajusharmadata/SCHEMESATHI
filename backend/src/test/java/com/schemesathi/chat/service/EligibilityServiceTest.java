package com.schemesathi.chat.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

import com.schemesathi.chat.dto.EligibilityInput;
import com.schemesathi.common.exception.BadRequestException;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class EligibilityServiceTest {

    private final UUID userId = UUID.randomUUID();

    @Mock
    private ChatService chatService;

    @InjectMocks
    private EligibilityService eligibilityService;

    @Test
    void buildsAQuestionFromTheFormValues() {
        String question = EligibilityService.buildQuestion(new EligibilityInput(42, 150000, " Uttar Pradesh ", " farmer "));

        assertThat(question)
                .contains("42 years old")
                .contains("work as farmer")
                .contains("live in Uttar Pradesh")
                .contains("Rs. 150000");
    }

    @Test
    void asksTheQuestionInANewConversation() {
        eligibilityService.check(userId, new EligibilityInput(42, 150000, "Uttar Pradesh", "farmer"));

        verify(chatService).ask(eq(userId), isNull(), contains("42 years old"));
    }

    @Test
    void rejectsInvalidForms() {
        assertThatThrownBy(() -> eligibilityService.check(userId, new EligibilityInput(-1, 0, "UP", "farmer")))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> eligibilityService.check(userId, new EligibilityInput(30, -5, "UP", "farmer")))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> eligibilityService.check(userId, new EligibilityInput(30, 0, " ", "farmer")))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> eligibilityService.check(userId, new EligibilityInput(30, 0, "UP", "x".repeat(101))))
                .isInstanceOf(BadRequestException.class);

        verifyNoInteractions(chatService);
    }
}
