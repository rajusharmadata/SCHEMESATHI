package com.schemesathi.auth.security;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;

class AppJwtConverterTest {

    private final AppJwtConverter converter = new AppJwtConverter();
    private final String userId = UUID.randomUUID().toString();

    @Test
    void everyoneGetsTheUserRoleAndTheUserIdAsName() {
        AbstractAuthenticationToken login = converter.convert(tokenWith(Map.of("role", "USER")));

        assertThat(login.getName()).isEqualTo(userId);
        assertThat(roles(login)).containsExactly("ROLE_USER");
    }

    @Test
    void adminRoleClaimGrantsTheAdminRole() {
        AbstractAuthenticationToken login = converter.convert(tokenWith(Map.of("role", "ADMIN")));

        assertThat(roles(login)).containsExactlyInAnyOrder("ROLE_USER", "ROLE_ADMIN");
    }

    @Test
    void missingOrUnknownRoleClaimNeverGrantsAdmin() {
        assertThat(roles(converter.convert(tokenWith(Map.of())))).containsExactly("ROLE_USER");
        assertThat(roles(converter.convert(tokenWith(Map.of("role", "SUPERUSER"))))).containsExactly("ROLE_USER");
    }

    private Jwt tokenWith(Map<String, Object> extraClaims) {
        return Jwt.withTokenValue("test-token")
                .header("alg", "HS256")
                .subject(userId)
                .claims(claims -> claims.putAll(extraClaims))
                .build();
    }

    private static List<String> roles(AbstractAuthenticationToken login) {
        return login.getAuthorities().stream().map(GrantedAuthority::getAuthority).toList();
    }
}
