package ewshop.encyclopedia;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.core.PageHead;
import ewshop.testing.SiteTest;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Optional;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

/** Together with the other pages, and with what the old generator may have left in its folder. */
@SiteTest
class EncyclopediaOnTheSiteTest {
    private static final Path GENERATED = Path.of("target/test-data/generated");
    private static final Path PAGE = GENERATED.resolve("encyclopedia/units/heron/unit-heron/index.html");
    private static final Path SITEMAP = GENERATED.resolve("sitemap.xml");

    @Autowired
    private MockMvcTester site;

    @AfterEach
    void removeWhatWasGenerated() throws IOException {
        Files.deleteIfExists(PAGE);
        Files.deleteIfExists(SITEMAP);
    }

    @Test
    void anOldGeneratedPageOrSitemapIsNotInTheWay() throws IOException {
        Files.createDirectories(PAGE.getParent());
        Files.writeString(PAGE, "<!doctype html><title>Old Heron</title>");
        Files.writeString(SITEMAP, "<urlset>old</urlset>");

        assertThat(site.get().uri("/encyclopedia/units/heron/unit-heron")).hasStatusOk().hasForwardedUrl("/encyclopedia.html");
        assertThat(site.get().uri("/sitemap.xml")).hasStatusOk().bodyText().contains("/encyclopedia/units/heron/unit-heron<").doesNotContain("old<");
    }

    @Test
    void thePagesOfTheSiteKeepTheirAddresses() {
        assertThat(site.get().uri("/units")).hasStatusOk().hasForwardedUrl("/units.html");
        assertThat(site.get().uri("/heroes/")).hasStatusOk().hasForwardedUrl("/heroes.html");
    }

    @Test
    void thePageIsWrittenIntoTheFileThatIsSent() {
        var page = new PageHead("Heron | Endless Legend 2", Optional.of("Flies."), Optional.of("/encyclopedia/units/heron"), true, "<h1>Heron</h1>");

        assertThat(site.get().uri("/encyclopedia.html").requestAttr(PageHead.IN_REQUEST, page)).hasStatusOk().hasHeader("Cache-Control", "no-cache")
                .bodyText().contains("<title>Heron | Endless Legend 2</title>", "<main><h1>Heron</h1></main>").doesNotContain("noindex");
        assertThat(site.get().uri("/encyclopedia.html")).hasStatusOk().bodyText().contains("noindex");
    }
}
