package com.schemesathi.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** {@code idToken} is the "credential" that Google gives the browser after "Sign in with Google". */
public record GoogleLoginRequest(@NotBlank @Size(max = 4096) String idToken) {
}
