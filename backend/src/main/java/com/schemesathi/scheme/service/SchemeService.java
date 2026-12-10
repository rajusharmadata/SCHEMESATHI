package com.schemesathi.scheme.service;

import com.schemesathi.common.exception.BadRequestException;
import com.schemesathi.common.exception.NotFoundException;
import com.schemesathi.rag.KnowledgeBase;
import com.schemesathi.scheme.dto.SchemeFilter;
import com.schemesathi.scheme.dto.SchemeInput;
import com.schemesathi.scheme.dto.SchemePage;
import com.schemesathi.scheme.entity.Scheme;
import com.schemesathi.scheme.repository.SchemeRepository;
import com.schemesathi.scheme.repository.SchemeSpecifications;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Service
@RequiredArgsConstructor
public class SchemeService {

    private static final int MAX_PAGE_SIZE = 50;
    private static final int MAX_NAME_LENGTH = 200;

    private final SchemeRepository schemes;
    private final KnowledgeBase knowledgeBase;

    @Transactional(readOnly = true)
    public SchemePage search(SchemeFilter filter, int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE); // never allow a huge page
        Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by("name"));

        Page<Scheme> result = schemes.findAll(SchemeSpecifications.matching(filter), pageable);
        return new SchemePage(
                result.getContent(), result.getTotalElements(), result.getNumber(), result.getSize(), result.getTotalPages());
    }

    @Transactional(readOnly = true)
    public Scheme getById(UUID id) {
        return schemes.findById(id).orElseThrow(() -> new NotFoundException("Scheme not found."));
    }

    @Transactional
    public Scheme create(SchemeInput input) {
        if (!StringUtils.hasText(input.name())) {
            throw new BadRequestException("The scheme name is required.");
        }
        if (input.name().trim().length() > MAX_NAME_LENGTH) {
            throw new BadRequestException("The scheme name must be at most " + MAX_NAME_LENGTH + " characters.");
        }
        return schemes.save(new Scheme(
                input.name().trim(),
                trimToNull(input.category()),
                trimToNull(input.state()),
                trimToNull(input.description()),
                trimToNull(input.sourceUrl())));
    }

    /**
     * Deletes the scheme, its document records (the database does this by itself) and its chunks.
     * Chunks go first on purpose: a leftover chunk could still produce answers from a deleted scheme,
     * which is worse than a half-finished delete.
     */
    @Transactional
    public void delete(UUID id) {
        Scheme scheme = getById(id);
        knowledgeBase.deleteByScheme(id);
        schemes.delete(scheme);
    }

    private static String trimToNull(String value) {
        return StringUtils.hasText(value) ? value.trim() : null;
    }
}
