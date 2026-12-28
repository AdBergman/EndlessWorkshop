package ewshop.platform;

import org.springframework.boot.jackson.autoconfigure.JsonMapperBuilderCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import tools.jackson.databind.DeserializationFeature;

/** Whoever sends more than the site reads, such as a field of an older page, gets no error for it. */
@Configuration
class JacksonJsonConfig {

    @Bean
    JsonMapperBuilderCustomizer ewshopJsonMapperCustomizer() {
        return builder -> builder.disable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES);
    }
}
