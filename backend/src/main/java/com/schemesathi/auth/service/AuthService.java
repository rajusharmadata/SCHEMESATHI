package com.schemesathi.auth.service;

import com.schemesathi.auth.dto.AuthResponse;
import com.schemesathi.auth.dto.Profile;
import com.schemesathi.auth.entity.Role;
import com.schemesathi.auth.entity.User;
import com.schemesathi.auth.repository.UserRepository;
import com.schemesathi.auth.security.AccessTokenService;
import com.schemesathi.auth.security.GoogleIdTokenVerifier;
import java.time.Duration;
import java.time.Instant;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** The two ways to log in: users with Google, admins with email and password. */
@Service
public class AuthService {

    private static final int MAX_FAILED_ATTEMPTS = 5;
    private static final Duration LOCK_DURATION = Duration.ofMinutes(15);

    private final GoogleIdTokenVerifier googleVerifier;
    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final AccessTokenService tokens;

    /** A real hash of a throw-away password. See {@link #authenticateAdmin}. */
    private final String dummyHash;

    public AuthService(GoogleIdTokenVerifier googleVerifier, UserRepository users,
                       PasswordEncoder passwordEncoder, AccessTokenService tokens) {
        this.googleVerifier = googleVerifier;
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.tokens = tokens;
        this.dummyHash = passwordEncoder.encode("not-a-real-password");
    }

    /**
     * Logs in with a Google ID token. The first login creates the account.
     *
     * Deliberately NOT @Transactional: the duplicate check in {@link #register} must see the database error
     * of its own save, not a transaction that is already marked as failed.
     */
    public AuthResponse loginWithGoogle(String idToken) {
        GoogleIdTokenVerifier.GoogleIdentity identity = googleVerifier.verify(idToken);
        User user = users.findByGoogleSubject(identity.subject()).orElseGet(() -> register(identity));
        return respond(user);
    }

    /**
     * Logs in an admin.
     * noRollbackFor: we throw an exception for a wrong password, but the failed-attempt counter
     * must still be saved. Without it the rollback would erase the counter and the lock would never trigger.
     */
    @Transactional(noRollbackFor = AuthenticationException.class)
    public AuthResponse loginAdmin(String email, String password) {
        return respond(authenticateAdmin(email, password));
    }

    private User register(GoogleIdTokenVerifier.GoogleIdentity identity) {
        String email = User.normalizeEmail(identity.email());
        if (users.existsByEmail(email)) {
            // Only possible for an admin's email. Google users must never end up in an admin account.
            throw new AccessDeniedException("This email address cannot be used to sign in with Google.");
        }
        try {
            return users.saveAndFlush(User.fromGoogle(email, identity.subject()));
        } catch (DataIntegrityViolationException createdByAnotherRequest) {
            // Two quick requests (for example a double click) registered the same person at the same moment.
            return users.findByGoogleSubject(identity.subject()).orElseThrow(() -> createdByAnotherRequest);
        }
    }

    private User authenticateAdmin(String rawEmail, String password) {
        Instant now = Instant.now();
        User admin = users.findByEmailAndRole(User.normalizeEmail(rawEmail), Role.ADMIN).orElse(null);

        if (admin == null) {
            // Do the same slow hashing work as for a real admin, so the response time does not reveal
            // which emails belong to admins.
            passwordEncoder.matches(password, dummyHash);
            throw invalidCredentials();
        }
        if (admin.isLocked(now)) {
            throw new LockedException("Too many failed attempts. Please try again later.");
        }
        if (!passwordEncoder.matches(password, admin.getPasswordHash())) {
            admin.recordFailedLogin(now, MAX_FAILED_ATTEMPTS, LOCK_DURATION);
            throw invalidCredentials();
        }
        admin.recordSuccessfulLogin();
        return admin;
    }

    /** The same message for "unknown email" and "wrong password", so an attacker learns nothing. */
    private static BadCredentialsException invalidCredentials() {
        return new BadCredentialsException("Invalid email or password.");
    }

    private AuthResponse respond(User user) {
        AccessTokenService.IssuedToken token = tokens.issue(user);
        return new AuthResponse(token.value(), "Bearer", token.expiresAt(),
                new Profile(user.getId().toString(), user.getEmail(), user.getRole()));
    }
}
