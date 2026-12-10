package com.schemesathi.scheme.repository;

import com.schemesathi.scheme.dto.SchemeFilter;
import com.schemesathi.scheme.entity.Scheme;
import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.util.StringUtils;

/** Builds the database query from the optional filters. A filter that is empty is simply skipped. */
public final class SchemeSpecifications {

    private SchemeSpecifications() {
    }

    public static Specification<Scheme> matching(SchemeFilter filter) {
        return (root, query, cb) -> {
            List<Predicate> conditions = new ArrayList<>();

            if (filter != null) {
                if (StringUtils.hasText(filter.category())) {
                    conditions.add(cb.equal(cb.lower(root.get("category")), filter.category().trim().toLowerCase()));
                }
                if (StringUtils.hasText(filter.state())) {
                    // A scheme without a state is national, so it is also available in this state.
                    conditions.add(cb.or(
                            cb.isNull(root.get("state")),
                            cb.equal(cb.lower(root.get("state")), filter.state().trim().toLowerCase())));
                }
                if (StringUtils.hasText(filter.search())) {
                    String pattern = "%" + filter.search().trim().toLowerCase() + "%";
                    conditions.add(cb.or(
                            cb.like(cb.lower(root.get("name")), pattern),
                            cb.like(cb.lower(root.get("description")), pattern)));
                }
            }
            return cb.and(conditions.toArray(new Predicate[0]));
        };
    }
}
