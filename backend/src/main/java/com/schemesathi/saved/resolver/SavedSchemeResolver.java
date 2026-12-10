package com.schemesathi.saved.resolver;

import com.schemesathi.auth.security.CurrentUser;
import com.schemesathi.saved.service.SavedSchemeService;
import com.schemesathi.scheme.entity.Scheme;
import java.security.Principal;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.graphql.data.method.annotation.Argument;
import org.springframework.graphql.data.method.annotation.MutationMapping;
import org.springframework.graphql.data.method.annotation.QueryMapping;
import org.springframework.stereotype.Controller;

@Controller
@RequiredArgsConstructor
public class SavedSchemeResolver {

    private final SavedSchemeService savedSchemeService;

    @QueryMapping
    public List<Scheme> savedSchemes(Principal principal) {
        return savedSchemeService.listSaved(CurrentUser.id(principal));
    }

    @MutationMapping
    public Scheme saveScheme(@Argument UUID schemeId, Principal principal) {
        return savedSchemeService.save(CurrentUser.id(principal), schemeId);
    }

    @MutationMapping
    public boolean unsaveScheme(@Argument UUID schemeId, Principal principal) {
        return savedSchemeService.unsave(CurrentUser.id(principal), schemeId);
    }
}
