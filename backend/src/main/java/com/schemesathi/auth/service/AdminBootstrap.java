package com.schemesathi.auth.service;

import com.schemesathi.auth.entity.User;
import com.schemesathi.auth.repository.UserRepository;
import com.schemesathi.config.AppProperties;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

/**
 * Creates the first admin at startup from ADMIN_EMAIL and ADMIN_PASSWORD, so there is no
 * hard-coded password in the code and no manual SQL. If the account already exists, nothing
 * changes, so restarting the server can never reset an admin's password.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class AdminBootstrap implements ApplicationRunner {

    static final int MIN_PASSWORD_LENGTH = 12;

    private final AppProperties properties;
    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(ApplicationArguments args) {
        AppProperties.Admin settings = properties.security().admin();
        if (!StringUtils.hasText(settings.email()) || !StringUtils.hasText(settings.password())) {
            log.info("ADMIN_EMAIL / ADMIN_PASSWORD are not set, so no admin account is created.");
            return;
        }
        if (settings.password().length() < MIN_PASSWORD_LENGTH) {
            throw new IllegalStateException("ADMIN_PASSWORD must have at least " + MIN_PASSWORD_LENGTH + " characters.");
        }

        String email = User.normalizeEmail(settings.email());
        if (users.existsByEmail(email)) {
            return;
        }
        users.save(User.admin(email, passwordEncoder.encode(settings.password())));
        log.info("Created the admin account {}", email);
    }
}
