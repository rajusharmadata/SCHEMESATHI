package com.schemesathi.unanswered.repository;

import com.schemesathi.unanswered.entity.UnansweredQuestion;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UnansweredQuestionRepository extends JpaRepository<UnansweredQuestion, UUID> {

    Page<UnansweredQuestion> findAllByOrderByCreatedAtDesc(Pageable pageable);
}
