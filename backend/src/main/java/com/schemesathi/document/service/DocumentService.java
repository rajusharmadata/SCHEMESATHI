package com.schemesathi.document.service;

import com.schemesathi.common.exception.BadRequestException;
import com.schemesathi.common.exception.NotFoundException;
import com.schemesathi.document.entity.SchemeDocument;
import com.schemesathi.document.repository.SchemeDocumentRepository;
import com.schemesathi.rag.KnowledgeBase;
import com.schemesathi.scheme.entity.Scheme;
import com.schemesathi.scheme.service.SchemeService;
import java.io.IOException;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.core.task.TaskRejectedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

@Service
@RequiredArgsConstructor
public class DocumentService {

    private static final byte[] PDF_SIGNATURE = {'%', 'P', 'D', 'F'}; // every real PDF starts with these bytes
    private static final int MAX_FILE_NAME_LENGTH = 255;

    private final SchemeService schemeService;
    private final SchemeDocumentRepository documents;
    private final DocumentProcessor processor;
    private final KnowledgeBase knowledgeBase;

    /** Checks the file, saves a PROCESSING record and starts the background work. Returns immediately. */
    public SchemeDocument upload(UUID schemeId, MultipartFile file, UUID uploadedBy) {
        Scheme scheme = schemeService.getById(schemeId);
        byte[] pdfBytes = readPdfBytes(file);
        String fileName = cleanFileName(file.getOriginalFilename());

        SchemeDocument document = documents.save(new SchemeDocument(schemeId, fileName, uploadedBy));
        try {
            processor.process(document.getId(), scheme, fileName, pdfBytes);
        } catch (TaskRejectedException queueIsFull) {
            document.markFailed("The server is busy. Please upload again in a few minutes.");
            documents.save(document);
        }
        return document;
    }

    @Transactional(readOnly = true)
    public List<SchemeDocument> listForScheme(UUID schemeId) {
        return documents.findBySchemeIdOrderByCreatedAtDesc(schemeId);
    }

    @Transactional
    public void delete(UUID documentId) {
        SchemeDocument document = documents.findById(documentId)
                .orElseThrow(() -> new NotFoundException("Document not found."));
        knowledgeBase.deleteByDocument(documentId);
        documents.delete(document);
    }

    private static byte[] readPdfBytes(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Please choose a PDF file.");
        }
        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException e) {
            throw new BadRequestException("The file could not be read.");
        }
        if (bytes.length < PDF_SIGNATURE.length || !startsWithPdfSignature(bytes)) {
            throw new BadRequestException("Only PDF files are accepted.");
        }
        return bytes;
    }

    private static boolean startsWithPdfSignature(byte[] bytes) {
        for (int i = 0; i < PDF_SIGNATURE.length; i++) {
            if (bytes[i] != PDF_SIGNATURE[i]) {
                return false;
            }
        }
        return true;
    }

    /** Keeps only the file name (no folders) and a safe length. */
    private static String cleanFileName(String original) {
        String name = StringUtils.getFilename(StringUtils.cleanPath(original == null ? "" : original));
        if (!StringUtils.hasText(name)) {
            return "document.pdf";
        }
        return name.length() <= MAX_FILE_NAME_LENGTH ? name : name.substring(0, MAX_FILE_NAME_LENGTH);
    }
}
