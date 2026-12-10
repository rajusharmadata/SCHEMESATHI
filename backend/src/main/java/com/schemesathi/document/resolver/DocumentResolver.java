package com.schemesathi.document.resolver;

import com.schemesathi.document.entity.SchemeDocument;
import com.schemesathi.document.service.DocumentService;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.graphql.data.method.annotation.Argument;
import org.springframework.graphql.data.method.annotation.MutationMapping;
import org.springframework.graphql.data.method.annotation.QueryMapping;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Controller;

@Controller
@RequiredArgsConstructor
public class DocumentResolver {

    private final DocumentService documentService;

    @QueryMapping
    @PreAuthorize("hasRole('ADMIN')")
    public List<SchemeDocument> documents(@Argument UUID schemeId) {
        return documentService.listForScheme(schemeId);
    }

    @MutationMapping
    @PreAuthorize("hasRole('ADMIN')")
    public boolean deleteDocument(@Argument UUID id) {
        documentService.delete(id);
        return true;
    }
}
