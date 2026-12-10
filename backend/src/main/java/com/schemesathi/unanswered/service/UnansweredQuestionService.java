package com.schemesathi.unanswered.service;

import com.schemesathi.unanswered.entity.UnansweredQuestion;
import com.schemesathi.unanswered.repository.UnansweredQuestionRepository;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class UnansweredQuestionService {

    private static final int MAX_PAGE_SIZE = 100;

    private final UnansweredQuestionRepository repository;

    public void record(UUID userId, String question) {
        repository.save(new UnansweredQuestion(userId, question));
    }

    @Transactional(readOnly = true)
    public List<UnansweredQuestion> list(int page, int size) {
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
        return repository.findAllByOrderByCreatedAtDesc(PageRequest.of(Math.max(page, 0), safeSize)).getContent();
    }
}
