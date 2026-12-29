package ewshop.web;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.testing.SiteTest;
import java.net.URI;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

@SiteTest
class UnknownAddressesTest {
    @Autowired
    private MockMvcTester site;

    @ParameterizedTest
    @ValueSource(strings = {"/nonsense", "/units/beacon/more", "/codex/Unit_Beacon", "/factions/Faction_Reed/more", "/districts/attic", "/admin/import",
            "/graphics/beacon.png", "//", "/encyclopedia///"})
    void aVisitorGetsThePageThatSaysSo(String address) {
        var answer = site.get().uri(URI.create("http://localhost" + address)).header("Accept", "text/html,application/xhtml+xml,*/*;q=0.8").exchange();

        assertThat(answer).hasStatus(404).hasForwardedUrl("/index.html");
        PageHead head = (PageHead) answer.getRequest().getAttribute(PageHead.IN_REQUEST);
        assertThat(head.title()).isEqualTo("Page not found | Endless Legend 2");
        assertThat(head.listed()).isFalse();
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
}
