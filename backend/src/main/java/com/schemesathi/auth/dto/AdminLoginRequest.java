package com.schemesathi.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AdminLoginRequest(
        @NotBlank @Size(max = 320) String email,
        // BCrypt only reads the first 72 bytes, so a longer password adds nothing
        @NotBlank @Size(max = 72) String password) {
}
