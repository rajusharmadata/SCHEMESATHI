package com.schemesathi.auth.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.schemesathi.auth.dto.AuthResponse;
import com.schemesathi.auth.entity.Role;
import com.schemesathi.auth.entity.User;
import com.schemesathi.auth.repository.UserRepository;
import com.schemesathi.auth.security.AccessTokenService;
import com.schemesathi.auth.security.GoogleIdTokenVerifier;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    private static final String PASSWORD = "correct-horse-battery";

    // Cost 4 is the cheapest BCrypt allows. It keeps the tests fast and tests the same logic.
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder(4);

    @Mock
    private GoogleIdTokenVerifier googleVerifier;

    @Mock
    private UserRepository users;

    @Mock
    private AccessTokenService tokens;

    private AuthService service;
    private User admin;

    @BeforeEach
    void setUp() {
        service = new AuthService(googleVerifier, users, encoder, tokens);
        admin = withId(User.admin("admin@example.com", encoder.encode(PASSWORD)));
    }

    // ---------- admin login ----------

    @Test
    void adminWithTheRightPasswordGetsAToken() {
        givenAdminExists();
        givenTokenIsIssued();

        AuthResponse response = service.loginAdmin("  Admin@Example.com ", PASSWORD);

        assertThat(response.accessToken()).isEqualTo("token");
        assertThat(response.user().role()).isEqualTo(Role.ADMIN);
        assertThat(response.user().email()).isEqualTo("admin@example.com");
    }

    @Test
    void aWrongPasswordIsRejectedAndCounted() {
        givenAdminExists();

        assertThatThrownBy(() -> service.loginAdmin("admin@example.com", "wrong"))
                .isInstanceOf(BadCredentialsException.class);
        assertThat(admin.getFailedLoginAttempts()).isEqualTo(1);
        verify(tokens, never()).issue(any());
    }

    @Test
    void anUnknownEmailGetsTheSameErrorAsAWrongPassword() {
        when(users.findByEmailAndRole("nobody@example.com", Role.ADMIN)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.loginAdmin("nobody@example.com", PASSWORD))
                .isInstanceOf(BadCredentialsException.class)
                .hasMessage("Invalid email or password.");
    }

    @Test
    void fiveWrongPasswordsLockTheAccountEvenForTheRightPassword() {
        givenAdminExists();
        for (int i = 0; i < 5; i++) {
            assertThatThrownBy(() -> service.loginAdmin("admin@example.com", "wrong"))
                    .isInstanceOf(BadCredentialsException.class);
        }

        assertThat(admin.isLocked(Instant.now())).isTrue();
        assertThatThrownBy(() -> service.loginAdmin("admin@example.com", PASSWORD))
                .isInstanceOf(LockedException.class);
    }

    @Test
    void aSuccessfulLoginResetsTheFailedAttempts() {
        givenAdminExists();
        givenTokenIsIssued();
        assertThatThrownBy(() -> service.loginAdmin("admin@example.com", "wrong"))
                .isInstanceOf(BadCredentialsException.class);

        service.loginAdmin("admin@example.com", PASSWORD);

        assertThat(admin.getFailedLoginAttempts()).isZero();
    }

    // ---------- Google login ----------

    @Test
    void theFirstGoogleLoginCreatesAUserAccount() {
        givenGoogleIdentity("google-1", "New.Person@Gmail.com");
        when(users.findByGoogleSubject("google-1")).thenReturn(Optional.empty());
        when(users.existsByEmail("new.person@gmail.com")).thenReturn(false);
        when(users.saveAndFlush(any(User.class))).thenAnswer(call -> withId(call.getArgument(0)));
        givenTokenIsIssued();

        AuthResponse response = service.loginWithGoogle("id-token");

        assertThat(response.user().role()).isEqualTo(Role.USER);
        assertThat(response.user().email()).isEqualTo("new.person@gmail.com");
    }

    @Test
    void aReturningGoogleUserIsNotCreatedAgain() {
        User existing = withId(User.fromGoogle("a@b.com", "google-1"));
        givenGoogleIdentity("google-1", "a@b.com");
        when(users.findByGoogleSubject("google-1")).thenReturn(Optional.of(existing));
        givenTokenIsIssued();

        service.loginWithGoogle("id-token");

        verify(users, never()).saveAndFlush(any());
    }

    @Test
    void googleCannotBeUsedToEnterAnAdminAccount() {
        givenGoogleIdentity("google-evil", "admin@example.com");
        when(users.findByGoogleSubject("google-evil")).thenReturn(Optional.empty());
        when(users.existsByEmail("admin@example.com")).thenReturn(true);

        assertThatThrownBy(() -> service.loginWithGoogle("id-token")).isInstanceOf(AccessDeniedException.class);
        verify(users, never()).saveAndFlush(any());
    }

    // ---------- helpers ----------

    private void givenAdminExists() {
        when(users.findByEmailAndRole("admin@example.com", Role.ADMIN)).thenReturn(Optional.of(admin));
    }

    private void givenGoogleIdentity(String subject, String email) {
        when(googleVerifier.verify("id-token")).thenReturn(new GoogleIdTokenVerifier.GoogleIdentity(subject, email));
    }

    private void givenTokenIsIssued() {
        when(tokens.issue(any(User.class)))
                .thenReturn(new AccessTokenService.IssuedToken("token", Instant.now().plusSeconds(3600)));
    }

    private static User withId(User user) {
        ReflectionTestUtils.setField(user, "id", UUID.randomUUID());
        return user;
    }
}
