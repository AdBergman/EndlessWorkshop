package ewshop.encyclopedia;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.testing.SiteTest;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

/** Together with the pages that were made for it. */
@SiteTest
class EncyclopediaOnTheSiteTest {
    private static final Path PAGE = Path.of("target/test-data/generated/encyclopedia/units/heron/unit-heron/index.html");

    @Autowired
    private MockMvcTester site;

    @AfterEach
    void removeThePage() throws IOException {
        Files.deleteIfExists(PAGE);
    }

    @Test
    void whatStillStandsAtItsAddressIsAnsweredWithItsPage() throws IOException {
        Files.createDirectories(PAGE.getParent());
        Files.writeString(PAGE, "<!doctype html><title>Heron</title>");

        assertThat(site.get().uri("/encyclopedia/units/heron/unit-heron")).hasStatusOk()
                .hasForwardedUrl("/__generated-seo/encyclopedia/units/heron/unit-heron/index.html");
        assertThat(site.get().uri("/units/heron")).hasStatus(301).hasHeader("Location", "/encyclopedia/units/heron/unit-heron");
    }

    @Test
    void thePagesOfTheSiteKeepTheirAddresses() {
        assertThat(site.get().uri("/units")).hasStatusOk().hasForwardedUrl("/units.html");
        assertThat(site.get().uri("/heroes/")).hasStatusOk().hasForwardedUrl("/heroes.html");
        assertThat(site.get().uri("/encyclopedia/units/nobody")).hasStatus(404).bodyText().contains("There is no page here");
    }
}
