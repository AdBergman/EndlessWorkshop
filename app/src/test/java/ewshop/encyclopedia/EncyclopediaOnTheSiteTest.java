package ewshop.encyclopedia;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.core.PageHead;
import ewshop.testing.SiteTest;
import java.net.URI;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

/** Together with the other pages. */
@SiteTest
class EncyclopediaOnTheSiteTest {
    @Autowired
    private MockMvcTester site;

    @Test
    void thePagesOfTheSiteKeepTheirAddresses() {
        assertThat(site.get().uri("/units")).hasStatusOk().hasForwardedUrl("/units.html");
        assertThat(site.get().uri("/heroes/")).hasStatusOk().hasForwardedUrl("/heroes.html");
        assertThat(site.get().uri("/encyclopedia/units/heron/unit-heron")).hasStatusOk().hasForwardedUrl("/encyclopedia.html");
        assertThat(site.get().uri("/sitemap.xml")).hasStatusOk().bodyText().contains("/encyclopedia/units/heron/unit-heron<");
    }

    @ParameterizedTest
    @ValueSource(strings = {"/nonsense", "/units/beacon/more", "/codex/Unit_Beacon", "/graphics/beacon.png", "//", "/encyclopedia///"})
    void anAddressWithoutAPageIsAPageWithAWayOnForAVisitorAndStill404(String address) {
        var answer = site.get().uri(URI.create("http://localhost" + address)).header("Accept", "text/html,application/xhtml+xml,*/*;q=0.8").exchange();

        assertThat(answer).hasStatus(404).hasForwardedUrl("/encyclopedia.html");
        assertThat(((PageHead) answer.getRequest().getAttribute(PageHead.IN_REQUEST)).content()).contains("Page not found", "href=\"/codex\"");
    }

    @Test
    void whatIsNoVisitorHearsItInTwoWords() {
        assertThat(site.get().uri("/graphics/gone.png").header("Accept", "image/webp,*/*")).hasStatus(404).hasForwardedUrl(null).hasBodyTextEqualTo("Not found.");
        assertThat(site.post().uri("/nonsense").header("Accept", "text/html")).hasStatus(404).hasForwardedUrl(null);
    }

    /** The site before the rebuild answered some of them, and with those of its admin its data could be changed. */
    @ParameterizedTest
    @CsvSource({"GET, /api/techs", "GET, /api/gone", "POST, /api/admin/import/units", "PUT, /api/admin/import/units", "DELETE, /api/admin/import/units"})
    void whoAsksForDataThatIsNotThereGetsAProblem(HttpMethod method, String address) {
        assertThat(site.method(method).uri(address).header("Accept", "text/html")).hasStatus(404).hasContentType(MediaType.APPLICATION_PROBLEM_JSON)
                .bodyJson().extractingPath("detail").isEqualTo("Nothing is at this address.");
    }

    @Test
    void nothingCanBeSentToAPage() {
        assertThat(site.post().uri("/units").header("Accept", "text/html")).hasStatus(405).hasContentType(MediaType.APPLICATION_PROBLEM_JSON);
    }

    @Test
    void thePageIsWrittenIntoTheFileThatIsSent() {
        var page = new PageHead("Heron | Endless Legend 2", Optional.of("Flies."), Optional.of("/encyclopedia/units/heron"), true, "<h1>Heron</h1>");

        assertThat(site.get().uri("/encyclopedia.html").requestAttr(PageHead.IN_REQUEST, page)).hasStatusOk().hasHeader("Cache-Control", "no-cache")
                .bodyText().contains("<title>Heron | Endless Legend 2</title>", "<main><h1>Heron</h1></main>").doesNotContain("noindex");
        assertThat(site.get().uri("/encyclopedia.html")).hasStatusOk().bodyText().contains("noindex");
    }
}
