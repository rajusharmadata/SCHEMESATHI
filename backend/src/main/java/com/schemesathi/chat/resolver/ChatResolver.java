package com.schemesathi.chat.resolver;

import com.schemesathi.auth.security.CurrentUser;
import com.schemesathi.chat.dto.Answer;
import com.schemesathi.chat.dto.AskQuestionInput;
import com.schemesathi.chat.dto.EligibilityInput;
import com.schemesathi.chat.entity.ChatMessage;
import com.schemesathi.chat.entity.ChatSession;
import com.schemesathi.chat.service.ChatService;
import com.schemesathi.chat.service.EligibilityService;
import java.security.Principal;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.graphql.data.method.annotation.Argument;
import org.springframework.graphql.data.method.annotation.MutationMapping;
import org.springframework.graphql.data.method.annotation.QueryMapping;
import org.springframework.stereotype.Controller;

/** GraphQL resolver for conversations. Every method only works on the logged-in user's own data. */
@Controller
@RequiredArgsConstructor
public class ChatResolver {

    private final ChatService chatService;
    private final EligibilityService eligibilityService;

    @QueryMapping
    public List<ChatSession> chatSessions(Principal principal) {
        return chatService.listSessions(CurrentUser.id(principal));
    }

    @QueryMapping
    public List<ChatMessage> chatMessages(@Argument UUID sessionId, Principal principal) {
        return chatService.listMessages(sessionId, CurrentUser.id(principal));
    }

    @MutationMapping
    public Answer askQuestion(@Argument AskQuestionInput input, Principal principal) {
        return chatService.ask(CurrentUser.id(principal), input.sessionId(), input.question());
    }

    @MutationMapping
    public Answer checkEligibility(@Argument EligibilityInput input, Principal principal) {
        return eligibilityService.check(CurrentUser.id(principal), input);
    }

    @MutationMapping
    public boolean deleteChatSession(@Argument UUID id, Principal principal) {
        return chatService.deleteSession(id, CurrentUser.id(principal));
    }
}
