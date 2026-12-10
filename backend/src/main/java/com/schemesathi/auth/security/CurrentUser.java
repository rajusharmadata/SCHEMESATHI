package com.schemesathi.auth.security;

import java.security.Principal;
import java.util.UUID;

/** Small helper: gets the user id of the person who made the request. */
public final class CurrentUser {

    private CurrentUser() {
    }

    public static UUID id(Principal principal) {
        return UUID.fromString(principal.getName());
    }
}
