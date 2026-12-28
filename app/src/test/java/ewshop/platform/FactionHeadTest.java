package ewshop.platform;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.testing.SiteTest;
import jakarta.servlet.RequestDispatcher;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

@SiteTest
class FactionHeadTest {
    @Autowired FactionHead head;
    @Autowired MockMvcTester site;

    /** Works on the html file that the frontend really has. */
    @ParameterizedTest
    @ValueSource(strings = {"/factions/Faction_Reed", "/factions/Faction_Reed/"})
    void aFactionHasItsOwnTitleDescriptionAndAddress(String address) throws IOException {
        String page = pageAt(address);

        assertThat(page).containsOnlyOnce("<title>Reed Folk | EL2 Factions | Endless Workshop</title>")
                .contains("property=\"og:title\" content=\"Reed Folk | EL2 Factions | Endless Workshop\"")
                .containsOnlyOnce("name=\"description\" content=\"Turns light off.\"")
                .contains("property=\"og:description\" content=\"Turns light off.\"", "name=\"twitter:description\" content=\"Turns light off.\"")
                .containsOnlyOnce("rel=\"canonical\" href=\"https://endlessworkshop.dev/factions/Faction_Reed\"")
                .contains("property=\"og:url\" content=\"https://endlessworkshop.dev/factions/Faction_Reed\"")
                .doesNotContain("ld+json").contains("<div id=\"root\"></div>");
    }

    @Test
    void aMinorFactionHasThemToo() throws IOException {
        assertThat(pageAt("/factions/Minor_Marsh")).containsOnlyOnce("<title>Marsh Choir | EL2 Factions | Endless Workshop</title>")
                .containsOnlyOnce("name=\"description\" content=\"Nobody has heard them twice.\"")
                .containsOnlyOnce("rel=\"canonical\" href=\"https://endlessworkshop.dev/factions/Minor_Marsh\"");
    }

    @ParameterizedTest
    @ValueSource(strings = {"/factions", "/factions/Faction_Moon", "/units"})
    void everyOtherAddressKeepsThePageAsItIs(String address) throws IOException {
        assertThat(pageAt(address)).isEqualTo(theFile());
    }

    @Test
    void whatIsSentHasIt() {
        var page = site.get().uri("/factions.html").requestAttr(RequestDispatcher.FORWARD_REQUEST_URI, "/factions/Faction_Reed");

        assertThat(page).hasStatusOk().bodyText().containsPattern(Pattern.compile("<html data-version=.*<title>Reed Folk \\| All</title>", Pattern.DOTALL));
        assertThat(site.get().uri("/factions.html")).hasStatusOk().bodyText().contains("<title>All</title>");
    }

    private String pageAt(String address) throws IOException {
        var request = new MockHttpServletRequest();
        request.setAttribute(RequestDispatcher.FORWARD_REQUEST_URI, address);
        return head.write(request, theFile());
    }

    private static String theFile() throws IOException {
        return Files.readString(Path.of("..", "frontend", "factions.html"));
    }
}
