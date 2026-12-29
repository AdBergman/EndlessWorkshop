package ewshop.app.config;

import org.jspecify.annotations.NonNull;
import org.jspecify.annotations.Nullable;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.util.Arrays;
import java.util.List;

@Configuration
public class WebConfig {

    private static final String NO_ORIGINS_ALLOWED = "https://cors-disabled.invalid";

    private final List<String> apiAllowedOrigins;

    public WebConfig(@Value("${ewshop.cors.allowed-origins:}") @Nullable String apiAllowedOrigins) {
        this.apiAllowedOrigins = parseAllowedOrigins(apiAllowedOrigins);
    }

    @Bean
    public WebMvcConfigurer webConfigurer() {
        return new WebMvcConfigurer() {

            @Override
            public void addCorsMappings(@NonNull CorsRegistry registry) {
                var registration = registry.addMapping("/api/**")
                        .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
                        .allowedHeaders("Content-Type", "X-Admin-Token");

                if (apiAllowedOrigins.contains("*")) {
                    registration.allowedOriginPatterns("*");
                } else if (apiAllowedOrigins.isEmpty()) {
                    registration.allowedOrigins(NO_ORIGINS_ALLOWED);
                } else {
                    registration.allowedOrigins(apiAllowedOrigins.toArray(String[]::new));
                }
            }
        };
    }

    private static List<String> parseAllowedOrigins(@Nullable String rawOrigins) {
        if (rawOrigins == null || rawOrigins.isBlank()) {
            return List.of();
        }

        return Arrays.stream(rawOrigins.split(","))
                .map(String::trim)
                .filter(origin -> !origin.isBlank())
                .distinct()
                .toList();
    }
}
