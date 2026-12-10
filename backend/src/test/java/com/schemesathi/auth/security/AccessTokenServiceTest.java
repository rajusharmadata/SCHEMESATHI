package com.schemesathi.auth.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.schemesathi.TestSettings;
import com.schemesathi.auth.entity.Role;
import com.schemesathi.auth.entity.User;
import com.schemesathi.config.AppProperties;
import com.schemesathi.config.JwtConfig;
import java.time.Duration;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.test.util.ReflectionTestUtils;

/** Issues a real token and reads it back with the real decoder: the same path a request takes. */
class AccessTokenServiceTest {

    private final AppProperties properties = TestSettings.properties();
    private final JwtConfig jwtConfig = new JwtConfig();
    private final JwtDecoder decoder = jwtConfig.jwtDecoder(properties);
    private final AccessTokenService service = new AccessTokenService(jwtConfig.jwtEncoder(properties), properties);

    @Test
    void issuedTokenCarriesUserIdEmailAndRole() {
        User admin = userWithId(User.admin("Admin@Example.com", "hash"));

        AccessTokenService.IssuedToken issued = service.issue(admin);
        Jwt jwt = decoder.decode(issued.value());

        assertThat(jwt.getSubject()).isEqualTo(admin.getId().toString());
        assertThat(jwt.getClaimAsString("email")).isEqualTo("admin@example.com");
        assertThat(AppJwtConverter.roleOf(jwt)).isEqualTo(Role.ADMIN);
        assertThat(jwt.getExpiresAt().getEpochSecond()).isEqualTo(issued.expiresAt().getEpochSecond());
    }

    @Test
    void expiryFollowsTheConfiguredLifetime() {
        User user = userWithId(User.fromGoogle("a@b.com", "google-1"));

        AccessTokenService.IssuedToken issued = service.issue(user);

        assertThat(Duration.between(java.time.Instant.now(), issued.expiresAt()))
                .isBetween(Duration.ofMinutes(59), Duration.ofMinutes(61));
    }

    @Test
    void aTamperedTokenIsRejected() {
        String token = service.issue(userWithId(User.fromGoogle("a@b.com", "google-1"))).value();
        String[] parts = token.split("\\.");
        String forgedPayload = java.util.Base64.getUrlEncoder().withoutPadding().encodeToString(
                "{\"sub\":\"x\",\"role\":\"ADMIN\",\"iss\":\"schemesathi-test\",\"exp\":9999999999}".getBytes());

        assertThatThrownBy(() -> decoder.decode(parts[0] + "." + forgedPayload + "." + parts[2]))
                .isInstanceOf(JwtException.class);
    }

    private static User userWithId(User user) {
        ReflectionTestUtils.setField(user, "id", UUID.randomUUID());
        return user;
    }
}
