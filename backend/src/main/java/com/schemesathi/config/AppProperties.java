package com.schemesathi.config;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Duration;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/**
 * Our own settings, read from the "app.*" settings in application.properties.
 * The values are checked when the server starts, so a wrong setting stops the
 * server immediately with a clear message instead of failing later.
 */
@Validated
@ConfigurationProperties(prefix = "app")
public record AppProperties(
        @Valid @NotNull Security security,
        @Valid @NotNull Cors cors,
        @Valid @NotNull Rag rag) {

    public record Security(
            @Valid @NotNull Jwt jwt,
            @Valid @NotNull Google google,
            @Valid @NotNull Admin admin) {
    }

    /** Our own login tokens. 32 characters = 256 bits, the minimum for the HS256 signature. */
    public record Jwt(
            @NotBlank @Size(min = 32) String secret,
            @NotBlank String issuer,
            @NotNull Duration accessTokenTtl) {
    }

    public record Google(@NotBlank String clientId) {
    }

    /** The first admin account. Both values may be empty, then no admin is created at startup. */
    public record Admin(String email, String password) {
    }

    public record Cors(@NotEmpty List<String> allowedOrigins) {
    }

    public record Rag(
            @Min(200) int chunkSizeChars,
            @Min(0) int chunkOverlapChars,
            @Min(1) @Max(20) int topK,
            @DecimalMin("0.0") @DecimalMax("1.0") double minSimilarity,
            @Min(10) int maxQuestionLength) {
    }
}
