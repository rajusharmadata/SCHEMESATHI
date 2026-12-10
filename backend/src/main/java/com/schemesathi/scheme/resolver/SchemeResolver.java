package com.schemesathi.scheme.resolver;

import com.schemesathi.scheme.dto.SchemeFilter;
import com.schemesathi.scheme.dto.SchemeInput;
import com.schemesathi.scheme.dto.SchemePage;
import com.schemesathi.scheme.entity.Scheme;
import com.schemesathi.scheme.service.SchemeService;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.graphql.data.method.annotation.Argument;
import org.springframework.graphql.data.method.annotation.MutationMapping;
import org.springframework.graphql.data.method.annotation.QueryMapping;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Controller;

/** GraphQL entry points for schemes. Each method name matches a field in graphql/scheme.graphqls. */
@Controller
@RequiredArgsConstructor
public class SchemeResolver {

    private final SchemeService schemeService;

    @QueryMapping
    public SchemePage schemes(@Argument SchemeFilter filter, @Argument int page, @Argument int size) {
        return schemeService.search(filter, page, size);
    }

    @QueryMapping
    public Scheme scheme(@Argument UUID id) {
        return schemeService.getById(id);
    }

    @MutationMapping
    @PreAuthorize("hasRole('ADMIN')")
    public Scheme createScheme(@Argument SchemeInput input) {
        return schemeService.create(input);
    }

    @MutationMapping
    @PreAuthorize("hasRole('ADMIN')")
    public boolean deleteScheme(@Argument UUID id) {
        schemeService.delete(id);
        return true;
    }
}
