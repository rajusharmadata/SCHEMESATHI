package com.schemesathi.saved.service;

import com.schemesathi.saved.entity.SavedScheme;
import com.schemesathi.saved.repository.SavedSchemeRepository;
import com.schemesathi.scheme.entity.Scheme;
import com.schemesathi.scheme.repository.SchemeRepository;
import com.schemesathi.scheme.service.SchemeService;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class SavedSchemeService {

    private final SavedSchemeRepository saved;
    private final SchemeRepository schemes;
    private final SchemeService schemeService;

    /** Returns the user's saved schemes, newest first. */
    @Transactional(readOnly = true)
    public List<Scheme> listSaved(UUID userId) {
        List<UUID> schemeIds = saved.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(SavedScheme::getSchemeId)
                .toList();

        // One query for all schemes, then put them back in "newest saved first" order.
        Map<UUID, Scheme> byId = schemes.findAllById(schemeIds).stream()
                .collect(Collectors.toMap(Scheme::getId, Function.identity()));
        return schemeIds.stream().map(byId::get).filter(Objects::nonNull).toList();
    }

    /** Saving twice is harmless. This method is not @Transactional so the duplicate check below can catch the error. */
    public Scheme save(UUID userId, UUID schemeId) {
        Scheme scheme = schemeService.getById(schemeId);
        if (!saved.existsByUserIdAndSchemeId(userId, schemeId)) {
            try {
                saved.save(new SavedScheme(userId, schemeId));
            } catch (DataIntegrityViolationException alreadySavedByAnotherRequest) {
                // Two quick clicks saved it at the same moment. The result is what the user wanted anyway.
            }
        }
        return scheme;
    }

    @Transactional
    public boolean unsave(UUID userId, UUID schemeId) {
        return saved.deleteByUserIdAndSchemeId(userId, schemeId) > 0;
    }
}
