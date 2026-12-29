package ewshop.web;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.GameData;
import ewshop.gamefile.GameFile;
import ewshop.testing.TestGameFile;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

class SitemapTest {
    private static final String SITE = "<url><loc>https://endlessworkshop.dev";
    private static final GameData GAME = GameFile.read(TestGameFile.create());

    private final MockMvcTester site = MockMvcTester.of(new Sitemap(GAME, new Addresses(GAME, AddressesTest.oldAddresses())));

    @Test
    void itHasThePagesOfTheSiteAndNoEntryOfTheCodex() {
        assertThat(site.get().uri("/sitemap.xml").header("Accept", "text/html")).hasStatusOk().hasContentType("application/xml").bodyText()
                .startsWith("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n").endsWith("</urlset>\n")
                .contains(SITE + "/units</loc></url>\n", SITE + "/quests?view=events<", SITE + "/factions/Faction_Reed<", SITE + "/factions/Minor_Marsh<",
                        SITE + "/quests/Story_Reed_1<", SITE + "/quests/events/Event_Storm<")
                .doesNotContain("view=entry", "?open=", "encyclopedia", "lastmod").as("nobody can reach it").doesNotContain("Story_Reed_Old");
    }
}
