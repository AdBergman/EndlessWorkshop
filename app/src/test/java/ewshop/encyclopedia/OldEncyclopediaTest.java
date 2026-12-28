package ewshop.encyclopedia;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.atelier.GameFile;
import ewshop.core.GameData;
import ewshop.core.OldAddress;
import ewshop.core.OldAddress.Lost;
import ewshop.testing.TestGameFile;
import java.net.URI;
import java.util.HashMap;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

/** By itself. What it leaves to the page that stands there is a 404 without a text here. */
class OldEncyclopediaTest {
    private final MockMvcTester site = MockMvcTester.create(MockMvcBuilders.routerFunctions(encyclopedia()).build());

    private static OldEncyclopedia encyclopedia() {
        GameData game = GameFile.read(TestGameFile.create());
        var old = new HashMap<>(AddressesTest.oldAddresses());
        old.put("tech/twine", new OldAddress("Tech_Twine", Optional.of(new Lost("Twine & <Thread>", false))));
        old.put("heroes/slipper", new OldAddress("Hero_Lost", Optional.of(new Lost("Slipper", true))));
        old.put("units/tallow-knight", new OldAddress("Unit_Tallow", Optional.of(new Lost("Tallow Knight", false))));
        return new OldEncyclopedia(game, new Addresses(game, old));
    }

    private MvcTestResult get(String address) {
        return site.get().uri(URI.create(address)).exchange();
    }

    @ParameterizedTest
    @CsvSource({
            "/encyclopedia/factions/reed-folk,                       /factions/Faction_Reed",
            "/encyclopedia/minorfactions/marsh-choir,                /factions/Minor_Marsh",
            "/encyclopedia/quests/lights-out,                        /quests/Story_Reed_1",
            "/encyclopedia/quests/lights-out/story-reed-1-next,      /quests/Story_Reed_1_Next",
            "/encyclopedia/districts/tall-lamp-post,                 /encyclopedia/districts/lamp-post/district-post",
            "/encyclopedia/units/old-name/unit-heron,                /encyclopedia/units/heron/unit-heron",
            "/encyclopedia/units/beacon/unit-beacon,                 /encyclopedia/units/beacon",
            "/encyclopedia/units/beacon/,                            /encyclopedia/units/beacon",
            "/units/beacon,                                          /encyclopedia/units/beacon",
            "/units/beacon/,                                         /encyclopedia/units/beacon",
            "/abilities/wit-of-old,                                  /encyclopedia/abilities/wit-of-old",
            "/heroes/ember,                                          /encyclopedia/heroes/ember/hero-ember",
            "/tech/rope,                                             /encyclopedia/tech/rope/tech-rope",
            "/encyclopedia/,                                         /encyclopedia",
            "/encyclopedia/units/,                                   /encyclopedia/units",
            "/encyclopedia/factions,                                 /factions",
            "/encyclopedia/minorfactions/,                           /factions?view=minor",
            "/encyclopedia/quests,                                   /quests"})
    void anAddressThatHasMovedLeadsOnInOneStep(String old, String today) {
        assertThat(get(old)).hasStatus(301).hasHeader("Location", today).hasHeader("Cache-Control", "no-cache");
        assertThat(get(today).getResponse().getRedirectedUrl()).isNull();
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "/encyclopedia", "/encyclopedia/units", "/encyclopedia/units/beacon", "/encyclopedia/units/heron/unit-heron",
            "/units", "/units/", "/tech", "/heroes/ember/more", "/districts/attic", "/factions/reed-folk", "/encyclopedias/units", "/api/game/info"})
    void whatStandsThereOrIsAnotherPageIsLeftAlone(String address) {
        assertThat(get(address)).hasStatus(404).body().isEmpty();
    }

    @Test
    void somethingElseThanReadingIsLeftAlone() {
        assertThat(site.post().uri("/encyclopedia/units/ghost")).hasStatus(404).body().isEmpty();
        assertThat(site.head().uri("/encyclopedia/units/ghost")).hasStatus(410);
    }

    @Test
    void whatNobodyCanGetAnyMoreIsGoneByItsName() {
        assertThat(get("/encyclopedia/units/tallow-knight")).hasStatus(410).hasContentType("text/html;charset=UTF-8").hasHeader("Cache-Control", "no-cache")
                .bodyText().contains("<title>Page gone | Endless Legend 2</title>", "<meta name=\"robots\" content=\"noindex\">",
                        "<h1>Tallow Knight is not in the game any more</h1>", "<p>Nobody can get it in Endless Legend 2, version 9.9.1.</p>",
                        "<a href=\"/codex?q=Tallow%20Knight\">Search for &quot;Tallow Knight&quot;</a>", "<a href=\"/units\">Open Units</a>");
        assertThat(get("/units/tallow-knight/")).hasStatus(410);
        assertThat(get("/encyclopedia/units/tallow-knight/unit-tallow-second")).hasStatus(410);
    }

    @Test
    void whatIsStillSomewhereInTheGameIsNotSaidToBeGone() {
        assertThat(get("/encyclopedia/heroes/slipper")).hasStatus(410).bodyText()
                .contains("<h1>Slipper has no page any more</h1>", "<p>The name is still in Endless Legend 2, version 9.9.1.</p>", ">Open Heroes</a>");
    }

    @Test
    void aNameIsWrittenAsText() {
        assertThat(get("/tech/twine")).hasStatus(410).bodyText().contains("<h1>Twine &amp; &lt;Thread&gt; is not in the game any more</h1>",
                "<a href=\"/codex?q=Twine%20%26%20%3CThread%3E\">Search for &quot;Twine &amp; &lt;Thread&gt;&quot;</a>").doesNotContain("<Thread>");
    }

    @Test
    void aNameThatTheOldSiteMadeUpIsNotPrinted() {
        assertThat(get("/encyclopedia/actions/mukag-light01")).hasStatus(410).bodyText()
                .contains("<h1>This page is gone</h1>", "It was about something that has no name in the game.", "<a href=\"/codex\">Open the Codex</a>")
                .doesNotContainIgnoringCase("mukag").doesNotContain("Search for");
    }

    @ParameterizedTest
    @CsvSource({
            "/encyclopedia/units/mystic-archr,         mystic%20archr,  mystic archr",
            "/encyclopedia/units/archr/unit-archr,     archr,           archr",
            "/units/archr,                             archr,           archr",
            "/encyclopedia/unitz,                      unitz,           unitz"})
    void anAddressWithASlipOffersToSearchForItsName(String address, String asked, String name) {
        assertThat(get(address)).hasStatus(404).hasContentType("text/html;charset=UTF-8").bodyText()
                .contains("<title>Page not found | Endless Legend 2</title>", "<meta name=\"robots\" content=\"noindex\">", "<h1>There is no page here</h1>",
                        "<p>The address may have a slip in it.</p>",
                        "<a href=\"/codex?q=" + asked + "\">Search for &quot;" + name + "&quot;</a> <a href=\"/codex\">Open the Codex</a>");
    }

    @ParameterizedTest
    @ValueSource(strings = {"/encyclopedia/units/%3Cb%3E", "/encyclopedia/Units/Beacon", "/encyclopedia/units//beacon", "/encyclopedia/units/a_b"})
    void whatIsNoNameIsNotRepeated(String address) {
        assertThat(get(address)).hasStatus(404).bodyText().contains("There is no page here").doesNotContain("Search for");
    }
}
