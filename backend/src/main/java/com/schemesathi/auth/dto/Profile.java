package com.schemesathi.auth.dto;

import com.schemesathi.auth.entity.Role;

/** The logged-in user. Returned by the "me" query and by the login endpoints. */
public record Profile(String id, String email, Role role) {
}
