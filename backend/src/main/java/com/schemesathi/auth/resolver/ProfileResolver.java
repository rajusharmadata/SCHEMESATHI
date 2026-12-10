package com.schemesathi.auth.resolver;

import com.schemesathi.auth.dto.Profile;
import com.schemesathi.auth.security.AppJwtConverter;
import org.springframework.graphql.data.method.annotation.QueryMapping;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Controller;

@Controller
public class ProfileResolver {

    @QueryMapping
    public Profile me(@AuthenticationPrincipal Jwt jwt) {
        return new Profile(jwt.getSubject(), jwt.getClaimAsString("email"), AppJwtConverter.roleOf(jwt));
    }
}
