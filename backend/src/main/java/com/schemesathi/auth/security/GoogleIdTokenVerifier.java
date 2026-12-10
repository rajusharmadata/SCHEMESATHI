package com.schemesathi.auth.security;

import com.schemesathi.config.AppProperties;
import java.util.List;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.AuthenticationServiceException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.BadJwtException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimNames;
import org.springframework.security.oauth2.jwt.JwtClaimValidator;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.stereotype.Component;

/**
 * Checks the "Sign in with Google" proof (a Google ID token) that the browser sends us.
 *
 * We accept it only if all of these are true:
 *   - the signature matches one of Google's public keys (downloaded and cached automatically),
 *   - it was issued by Google,
 *   - it was issued for OUR app (audience = our Client ID), so a token made for another app is rejected,
 *   - it has not expired, and
 *   - Google confirmed the email address (email_verified).
 *
 * This is deliberately not a JwtDecoder bean: Spring Security's own JwtDecoder bean is the one that checks OUR tokens.
 */
@Component
public class GoogleIdTokenVerifier {

    public record GoogleIdentity(String subject, String email) {
    }

    private static final Logger log = LoggerFactory.getLogger(GoogleIdTokenVerifier.class);

    private static final String GOOGLE_KEYS_URL = "https://www.googleapis.com/oauth2/v3/certs";
    // Google uses both spellings, with and without "https://"
    private static final Set<String> GOOGLE_ISSUERS = Set.of("https://accounts.google.com", "accounts.google.com");

    private final JwtDecoder decoder;

    /** The constructor Spring uses. @Autowired is required because there is a second constructor for tests. */
    @Autowired
    public GoogleIdTokenVerifier(AppProperties properties) {
        this(buildDecoder(properties.security().google().clientId()));
    }

    /** Lets tests supply their own decoder, so they do not need the internet. */
    GoogleIdTokenVerifier(JwtDecoder decoder) {
        this.decoder = decoder;
    }

    public GoogleIdentity verify(String idToken) {
        try {
            Jwt jwt = decoder.decode(idToken);
            String email = jwt.getClaimAsString("email");
            if (email == null || email.isBlank()) {
                throw new BadCredentialsException("Google did not share an email address.");
            }
            return new GoogleIdentity(jwt.getSubject(), email);
        } catch (BadJwtException e) {
            throw new BadCredentialsException("Invalid Google sign-in.", e);
        } catch (JwtException e) {
            // Not the user's fault: for example, Google's keys could not be downloaded.
            log.error("Could not check the Google token", e);
            throw new AuthenticationServiceException("Google sign-in is not available right now. Please try again.", e);
        }
    }

    private static NimbusJwtDecoder buildDecoder(String clientId) {
        NimbusJwtDecoder decoder = NimbusJwtDecoder.withJwkSetUri(GOOGLE_KEYS_URL)
                .jwsAlgorithm(SignatureAlgorithm.RS256)
                .build();
        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
                JwtValidators.createDefault(), // expiry and "not before" times
                new JwtClaimValidator<Object>(JwtClaimNames.ISS,
                        iss -> iss != null && GOOGLE_ISSUERS.contains(iss.toString())),
                new JwtClaimValidator<List<String>>(JwtClaimNames.AUD,
                        aud -> aud != null && aud.contains(clientId)),
                new JwtClaimValidator<Object>("email_verified",
                        verified -> verified != null && Boolean.parseBoolean(verified.toString()))));
        return decoder;
    }
}
