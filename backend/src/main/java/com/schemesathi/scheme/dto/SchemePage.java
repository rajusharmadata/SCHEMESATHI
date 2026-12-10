package com.schemesathi.scheme.dto;

import com.schemesathi.scheme.entity.Scheme;
import java.util.List;

/** One page of schemes plus the numbers a UI needs to draw "Next / Previous" buttons. */
public record SchemePage(List<Scheme> items, long totalItems, int page, int size, int totalPages) {
}
