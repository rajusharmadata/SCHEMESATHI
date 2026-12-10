package com.schemesathi.auth.controller;

import com.schemesathi.auth.dto.AdminLoginRequest;
import com.schemesathi.auth.dto.AuthResponse;
import com.schemesathi.auth.dto.GoogleLoginRequest;
import com.schemesathi.auth.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * The login doors. They are plain REST on purpose: this keeps /graphql locked for everyone who is
 * not logged in, with no exceptions to remember. Everything else in the API is GraphQL.
 */
@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    /** User site: "Sign in with Google". */
    @PostMapping("/google")
    public AuthResponse google(@Valid @RequestBody GoogleLoginRequest request) {
        return authService.loginWithGoogle(request.idToken());
    }

    /** Admin site: email and password. */
    @PostMapping("/admin/login")
    public AuthResponse adminLogin(@Valid @RequestBody AdminLoginRequest request) {
        return authService.loginAdmin(request.email(), request.password());
    }
}
