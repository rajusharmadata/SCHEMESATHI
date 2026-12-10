package com.schemesathi.saved.repository;

import com.schemesathi.saved.entity.SavedScheme;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;

public interface SavedSchemeRepository extends JpaRepository<SavedScheme, UUID> {

    List<SavedScheme> findByUserIdOrderByCreatedAtDesc(UUID userId);

    boolean existsByUserIdAndSchemeId(UUID userId, UUID schemeId);

    @Transactional
    long deleteByUserIdAndSchemeId(UUID userId, UUID schemeId);
}
