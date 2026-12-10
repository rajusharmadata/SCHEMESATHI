package com.schemesathi.auth.security;

import com.schemesathi.auth.entity.User;
import com.schemesathi.config.AppProperties;
import java.time.Instant;
import lombok.RequiredArgsConstructor;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Component;

/** Creates the signed login token (JWT) that the frontend sends with every request. */
@Component
@RequiredArgsConstructor
public class AccessTokenService {

    public record IssuedToken(String value, Instant expiresAt) {
    }

    private final JwtEncoder encoder;
    private final AppProperties properties;

    public IssuedToken issue(User user) {
        AppProperties.Jwt settings = properties.security().jwt();
        Instant now = Instant.now();
        Instant expiresAt = now.plus(settings.accessTokenTtl());

        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(settings.issuer())
                .subject(user.getId().toString())
                .issuedAt(now)
                .expiresAt(expiresAt)
                .claim("email", user.getEmail())
                .claim(AppJwtConverter.ROLE_CLAIM, user.getRole().name())
                .build();

        String token = encoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims))
                .getTokenValue();
        return new IssuedToken(token, expiresAt);
    }
}
