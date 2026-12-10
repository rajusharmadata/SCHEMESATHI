package com.schemesathi.auth.security;

import com.schemesathi.auth.entity.Role;
import java.util.ArrayList;
import java.util.List;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;

/**
 * Turns a verified login token into a Spring Security login.
 *
 * Everyone gets ROLE_USER. An admin also gets ROLE_ADMIN. The role is written into the token
 * by {@link AccessTokenService} and the token is signed, so nobody can change it.
 */
@Component
public class AppJwtConverter implements Converter<Jwt, AbstractAuthenticationToken> {

    static final String ROLE_CLAIM = "role";
    static final String ROLE_USER = "ROLE_USER";
    static final String ROLE_ADMIN = "ROLE_ADMIN";

    @Override
    public AbstractAuthenticationToken convert(Jwt jwt) {
        List<GrantedAuthority> authorities = new ArrayList<>();
        authorities.add(new SimpleGrantedAuthority(ROLE_USER));
        if (roleOf(jwt) == Role.ADMIN) {
            authorities.add(new SimpleGrantedAuthority(ROLE_ADMIN));
        }
        // The third argument is the "name" of the user. We use the user id (the token's subject).
        return new JwtAuthenticationToken(jwt, authorities, jwt.getSubject());
    }

    public static Role roleOf(Jwt jwt) {
        return Role.ADMIN.name().equals(jwt.getClaimAsString(ROLE_CLAIM)) ? Role.ADMIN : Role.USER;
    }
}
