package com.schemesathi.document.repository;

import com.schemesathi.document.entity.SchemeDocument;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SchemeDocumentRepository extends JpaRepository<SchemeDocument, UUID> {

    List<SchemeDocument> findBySchemeIdOrderByCreatedAtDesc(UUID schemeId);
}
