package ewshop.platform;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.testing.SiteTest;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

@SiteTest
@ExtendWith(OutputCaptureExtension.class)
class RequestLoggingFilterTest {
    @Autowired MockMvcTester site;

    @Test
    void everyRequestLeavesALineWithItsAnswer(CapturedOutput log) {
        assertThat(site.get().uri("/api/game/info?lamp=1").header("X-Request-Id", "lamp-7")).hasHeader("X-Request-Id", "lamp-7");
        assertThat(site.get().uri("/api/game/things/no-lamp")).containsHeader("X-Request-Id");

        assertThat(log.getOut().lines()).anyMatch(line -> line.contains("INFO") && line.contains("HTTP GET /api/game/info?lamp=1 -> 200 ("))
                .anyMatch(line -> line.contains("WARN") && line.contains("HTTP GET /api/game/things/no-lamp -> 404 ("));
    }

    @Test
    void aPictureOrAScriptLeavesNone(CapturedOutput log) {
        assertThat(site.get().uri("/assets/lamp-1a2b3c4d.js")).hasStatusOk();
        site.get().uri("/icons/no-lamp.svg").exchange();

        assertThat(log.getOut()).doesNotContain("HTTP GET /assets/", "HTTP GET /icons/");
    }
}
