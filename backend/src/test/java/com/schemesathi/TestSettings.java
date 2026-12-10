package com.schemesathi;

import com.schemesathi.config.AppProperties;
import java.time.Duration;
import java.util.List;

/** Ready-made settings for unit tests, so each test only states what it cares about. */
public final class TestSettings {

    public static final String JWT_SECRET = "test-secret-that-is-at-least-32-characters-long";
    public static final String JWT_ISSUER = "schemesathi-test";
    public static final String GOOGLE_CLIENT_ID = "test-client-id.apps.googleusercontent.com";

    private TestSettings() {
    }

    public static AppProperties properties() {
        return properties(new AppProperties.Rag(1000, 150, 5, 0.45, 500));
    }

    public static AppProperties properties(AppProperties.Rag rag) {
        return new AppProperties(
                new AppProperties.Security(
                        new AppProperties.Jwt(JWT_SECRET, JWT_ISSUER, Duration.ofMinutes(60)),
                        new AppProperties.Google(GOOGLE_CLIENT_ID),
                        new AppProperties.Admin("", "")),
                new AppProperties.Cors(List.of("http://localhost:5173")),
                rag);
    }
}
