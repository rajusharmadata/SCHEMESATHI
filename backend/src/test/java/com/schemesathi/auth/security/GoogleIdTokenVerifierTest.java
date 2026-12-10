package com.schemesathi.auth.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.AuthenticationServiceException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.oauth2.jwt.BadJwtException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;

/** The signature and claim checks belong to Spring's decoder. These tests cover how we react to its result. */
class GoogleIdTokenVerifierTest {

    private final JwtDecoder decoder = mock(JwtDecoder.class);
    private final GoogleIdTokenVerifier verifier = new GoogleIdTokenVerifier(decoder);

    @Test
    void returnsTheGoogleIdAndEmailOfAValidToken() {
        when(decoder.decode("good")).thenReturn(Jwt.withTokenValue("good")
                .header("alg", "RS256").subject("google-123").claim("email", "a@b.com").build());

        GoogleIdTokenVerifier.GoogleIdentity identity = verifier.verify("good");

        assertThat(identity.subject()).isEqualTo("google-123");
        assertThat(identity.email()).isEqualTo("a@b.com");
    }

    @Test
    void aTokenThatFailsTheChecksIsRejectedAsBadCredentials() {
        when(decoder.decode("bad")).thenThrow(new BadJwtException("wrong audience"));

        assertThatThrownBy(() -> verifier.verify("bad")).isInstanceOf(BadCredentialsException.class);
    }

    @Test
    void aTokenWithoutEmailIsRejected() {
        when(decoder.decode("no-email")).thenReturn(Jwt.withTokenValue("no-email")
                .header("alg", "RS256").subject("google-123").build());

        assertThatThrownBy(() -> verifier.verify("no-email")).isInstanceOf(BadCredentialsException.class);
    }

    @Test
    void googleBeingUnreachableIsAServiceProblemNotABadLogin() {
        when(decoder.decode("any")).thenThrow(new JwtException("could not download Google's keys"));

        assertThatThrownBy(() -> verifier.verify("any")).isInstanceOf(AuthenticationServiceException.class);
    }
}
