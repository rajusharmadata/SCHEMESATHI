package com.schemesathi.auth.dto;

import java.time.Instant;

/** What the login endpoints return. The frontend sends {@code accessToken} as "Authorization: Bearer ...". */
public record AuthResponse(String accessToken, String tokenType, Instant expiresAt, Profile user) {
}
