package ewshop.config;

import static org.assertj.core.api.Assertions.assertThat;

import io.micrometer.core.instrument.MeterRegistry;
import io.micrometer.core.instrument.Timer;
import io.micrometer.registry.otlp.OtlpMetricsSender;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.EnableAutoConfiguration;
import org.springframework.boot.test.context.ConfigDataApplicationContextInitializer;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;

/** Spring Boot leaves the export out without a word when a library is missing, and then the graphs are empty. Nothing here uses the network. */
class MetricsExportTest {
    private final List<OtlpMetricsSender.Request> sent = new ArrayList<>();
    private final ApplicationContextRunner production = new ApplicationContextRunner()
            .withInitializer(new ConfigDataApplicationContextInitializer())
            .withUserConfiguration(WhatSpringFinds.class)
            .withBean(OtlpMetricsSender.class, () -> sent::add)
            .withPropertyValues("spring.profiles.active=prod", "OTLP_METRICS_URL=http://lamps.invalid/v1/metrics", "OTLP_AUTH_HEADER=Basic lamp");

    @Test
    void switchedOnItSendsToTheAddressWithTheKey() {
        // What is left is sent when the site stops, so nobody has to wait for the minute
        production.withPropertyValues("OTLP_METRICS_ENABLED=true").run(site -> Timer.builder("http.server.requests")
                .register(site.getBean(MeterRegistry.class)).record(Duration.ofMillis(70)));

        assertThat(sent).singleElement().satisfies(request -> {
            assertThat(request.getAddress()).isEqualTo("http://lamps.invalid/v1/metrics");
            assertThat(request.getHeaders()).containsEntry("Authorization", "Basic lamp");
            assertThat(new String(request.getMetricsData())).contains("http.server.requests", "service.namespace");
        });
    }

    @Test
    void switchedOffItSendsNothing() {
        production.run(site -> assertThat(site).hasNotFailed());

        assertThat(sent).isEmpty();
    }

    @EnableAutoConfiguration
    static class WhatSpringFinds {}
}
