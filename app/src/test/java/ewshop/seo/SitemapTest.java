package ewshop.seo;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.application.codex.Codex;
import ewshop.domain.GameData;
import ewshop.gamefile.GameFile;
import ewshop.testing.TestGameFile;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

class SitemapTest {
    private final GameData game = GameFile.read(TestGameFile.create());
    private final Codex codex = Codex.of(game);
    private final Addresses addresses = new Addresses(game, AddressesTest.oldAddresses());
    private final ListPages lists = new ListPages(game, addresses);
    private final Encyclopedia encyclopedia = EncyclopediaTest.of(game, codex, addresses, lists);
    private final Sitemap sitemap = new Sitemap(game, codex, addresses, encyclopedia, lists);

    @Test
    void itHasEveryPageOnceAndNoneThatLeadsOnOrThatNobodyShouldFind() {
        List<String> all = sitemap.addresses().toList();

        assertThat(all).doesNotHaveDuplicates().contains("/units", "/quests?view=events", "/factions/Faction_Reed", "/factions/Minor_Marsh", "/quests/Story_Reed_1",
                "/quests/events/Event_Storm", "/encyclopedia", "/encyclopedia/words", "/encyclopedia/units/beacon", "/encyclopedia/bonuses/dazzled/status-dazzled");
        assertThat(all).doesNotContain("/encyclopedia/factions", "/encyclopedia/quests", "/encyclopedia/units/ghost")
                .noneMatch(address -> address.startsWith("/codex?entry") || address.startsWith("/heroes?open"));
        assertThat(all).filteredOn(address -> address.matches("/encyclopedia/.+/.+")).allSatisfy(address ->
                assertThat(encyclopedia.pageOf(addresses.thingAt(address.substring("/encyclopedia/".length())).orElseThrow()).listed()).isTrue());
    }

    @Test
    void itIsXmlWithWholeAddressesAndWithoutDates() {
        var site = MockMvcTester.create(MockMvcBuilders.routerFunctions(sitemap).build());

        assertThat(site.get().uri("/sitemap.xml")).hasStatusOk().hasContentType("application/xml").bodyText()
                .startsWith("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n")
                .contains("<url><loc>https://endlessworkshop.dev/encyclopedia/units/beacon</loc></url>").endsWith("</urlset>\n").doesNotContain("lastmod");
        assertThat(site.post().uri("/sitemap.xml")).hasStatus(404);
    }

    @Test
    void whoHasItAlreadyDoesNotGetItAgain() {
        var site = MockMvcTester.create(MockMvcBuilders.routerFunctions(sitemap).build());
        String etag = site.get().uri("/sitemap.xml").exchange().getResponse().getHeader("ETag");

        assertThat(site.get().uri("/sitemap.xml").header("If-None-Match", etag)).hasStatus(304).hasHeader("ETag", etag).hasHeader("Cache-Control", "no-cache")
                .body().isEmpty();
        assertThat(site.get().uri("/sitemap.xml").header("If-None-Match", "W/\"old\"")).hasStatusOk().bodyText().contains("<urlset");
    }
}
