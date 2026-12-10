package com.schemesathi.document.controller;

import com.schemesathi.auth.security.CurrentUser;
import com.schemesathi.document.entity.DocumentStatus;
import com.schemesathi.document.entity.SchemeDocument;
import com.schemesathi.document.service.DocumentService;
import java.security.Principal;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/**
 * The ONLY REST endpoint in the project. GraphQL has no standard way to upload files,
 * so PDF upload is a normal multipart request. Everything else is GraphQL.
 */
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/schemes/{schemeId}/documents")
public class DocumentUploadController {

    private final DocumentService documentService;

    public record UploadResponse(UUID documentId, String fileName, DocumentStatus status) {
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UploadResponse> upload(
            @PathVariable UUID schemeId,
            @RequestParam("file") MultipartFile file,
            Principal principal) {

        SchemeDocument document = documentService.upload(schemeId, file, CurrentUser.id(principal));
        // 202 Accepted = "we received it and are working on it". Poll the "documents" GraphQL query for the status.
        return ResponseEntity.accepted()
                .body(new UploadResponse(document.getId(), document.getFileName(), document.getStatus()));
    }
}
