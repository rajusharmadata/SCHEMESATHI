package com.schemesathi.unanswered.resolver;

import com.schemesathi.unanswered.entity.UnansweredQuestion;
import com.schemesathi.unanswered.service.UnansweredQuestionService;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.graphql.data.method.annotation.Argument;
import org.springframework.graphql.data.method.annotation.QueryMapping;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Controller;

@Controller
@RequiredArgsConstructor
public class UnansweredQuestionResolver {

    private final UnansweredQuestionService service;

    @QueryMapping
    @PreAuthorize("hasRole('ADMIN')")
    public List<UnansweredQuestion> unansweredQuestions(@Argument int page, @Argument int size) {
        return service.list(page, size);
    }
}
