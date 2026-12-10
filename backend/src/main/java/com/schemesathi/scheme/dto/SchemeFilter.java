package com.schemesathi.scheme.dto;


/** Optional filters for the schemes list. Any field may be null. */
public record SchemeFilter(String category, String state, String search) {
}
