package ewshop.encyclopedia;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.atelier.GameFile;
import ewshop.core.GameData;
import ewshop.core.OldAddress;
import ewshop.core.OldAddress.Lost;
import ewshop.core.OldAddress.Why;
import ewshop.core.PageHead;
import ewshop.core.codex.Codex;
import ewshop.core.search.Search;
import ewshop.testing.TestGameFile;
import java.net.URI;
import java.util.HashMap;
import java.util.Optional;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

/** By itself, on the invented game. */
class EncyclopediaTest {
    private final MockMvcTester site = MockMvcTester.create(MockMvcBuilders.routerFunctions(encyclopedia()).build());

    private static Encyclopedia encyclopedia() {
        GameData game = GameFile.read(TestGameFile.create());
        var old = new HashMap<>(AddressesTest.oldAddresses());
        old.put("tech/twine", lost("Twine & <Thread>", Why.HIDDEN, null));
        old.put("heroes/slipper", lost("Slipper", Why.IN_A_QUEST, "Story_Reed_1"));
        old.put("units/moth-king", lost("Moth King", Why.IN_FORTRESSES, "GameDust"));
        old.put("districts/porch", lost("Porch", Why.STILL_IN_THE_GAME, null));
        var addresses = new Addresses(game, old);
        return of(game, Codex.of(game), addresses, new ListPages(game, addresses));
    }

    static Encyclopedia of(GameData game, Codex codex, Addresses addresses, ListPages lists) {
        var search = new Search(game.things(), game.units().units(), game.quests(), game.codex());
        return new Encyclopedia(game, codex, addresses, new AllFacts(game, addresses), lists, new MissingPages(game, addresses, search));
    }

    private static OldAddress lost(String name, Why why, @Nullable String goal) {
        return new OldAddress("Lost", Optional.empty(), Optional.of(new Lost(name, why, Optional.ofNullable(goal))));
    }

    private MvcTestResult get(String address) {
        return site.get().uri(URI.create(address)).exchange();
    }

    /** What is written into the html file. */
    private static PageHead pageOf(MvcTestResult answer) {
        assertThat(answer).hasForwardedUrl("/encyclopedia.html");
        return (PageHead) answer.getRequest().getAttribute(PageHead.IN_REQUEST);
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
    @CsvSource({
            "/encyclopedia/units/beacon,            Beacon",
            "/encyclopedia/units/heron/unit-heron,  Heron",
            "/encyclopedia/words/copper/gamedust,   Copper",
            "/encyclopedia/councilors/mother-midge, Mother Midge"})
    void everyThingHasAPageWithItsNameAndItsAddress(String address, String name) {
        MvcTestResult answer = get(address);

        assertThat(answer).hasStatusOk();
        assertThat(pageOf(answer).title()).startsWith(name).endsWith(" | Endless Legend 2");
        assertThat(pageOf(answer).description()).isPresent();
        assertThat(pageOf(answer).address()).contains(address);
        assertThat(pageOf(answer).content()).containsOnlyOnce("<h1>" + name + "</h1>").contains("Endless Legend 2, version 9.9.1");
    }

    @Test
    void aListHasTheNamesOfItsKindByLetter() {
        PageHead units = pageOf(get("/encyclopedia/units"));

        assertThat(units.title()).isEqualTo("Units from A to Z | Endless Legend 2");
        assertThat(units.description().orElseThrow()).matches("All \\d+ units of Endless Legend 2 by name\\.");
        assertThat(units.address()).contains("/encyclopedia/units");
        assertThat(units.content()).contains("<h1>Units from A to Z</h1>", "href=\"/units\">Open Units</a>", "<a href=\"#h\">H</a>",
                "<section id=\"h\"><h2>H</h2>", "<a href=\"/encyclopedia/units/heron/unit-heron\">Heron</a>");
    }

    @Test
    void theFrontHasAllListsAndTheirNumbersAlsoOfThoseOnTheSite() {
        PageHead front = pageOf(get("/encyclopedia"));

        assertThat(front.address()).contains("/encyclopedia");
        assertThat(front.content()).containsPattern("<a href=\"/encyclopedia/words\">Words</a> <small>\\d+</small>")
                .containsPattern("<li><a href=\"/quests\">Quests</a> <small>\\d+</small></li>")
                .contains("<li><a href=\"/factions?view=minor\">Minor factions</a> <small>2</small></li>");
    }

    @ParameterizedTest
    @ValueSource(strings = {"/units", "/units/", "/tech", "/heroes/ember/more", "/districts/attic", "/factions/reed-folk", "/encyclopedias/units", "/api/game/info"})
    void anotherPageIsLeftAlone(String address) {
        assertThat(get(address)).hasStatus(404).hasForwardedUrl(null);
    }

    @Test
    void somethingElseThanReadingIsLeftAlone() {
        assertThat(site.post().uri("/encyclopedia/units/ghost")).hasStatus(404).hasForwardedUrl(null);
        assertThat(site.head().uri("/encyclopedia/units/ghost")).hasStatus(410);
    }

    private void isGone(String address, String heading, String text, String... buttons) {
        assertThat(get(address)).hasStatus(410);
        PageHead page = pageOf(get(address));
        assertThat(page.title()).isEqualTo("Page gone | Endless Legend 2");
        assertThat(page.listed()).isFalse();
        assertThat(page.address()).isEmpty();
        assertThat(page.content()).isEqualTo("<header><h1>" + heading + "</h1></header><div class=\"says\"><p>" + text + "</p></div><p class=\"way-in\">"
                + String.join("", buttons) + "</p>");
    }

    @Test
    void whatHasNoPageAnyMoreSaysWhyAndLeadsToTheBestThingInstead() {
        isGone("/encyclopedia/tech/twine", "Twine &amp; &lt;Thread&gt; has no page any more",
                "Endless Legend 2, version 9.9.1, hides it, and we know no way to get it.",
                "<a class=\"button\" href=\"/tech\">Open Technologies</a>");
        isGone("/heroes/slipper/", "Slipper has no page any more", "This Hero belongs to a quest of the Reed Folk.",
                "<a class=\"button\" href=\"/quests/Story_Reed_1\">Open the quest &quot;Lights Out&quot;</a>",
                "<a class=\"button\" href=\"/heroes\">Open Heroes</a>");
        isGone("/encyclopedia/units/moth-king/unit-moth-second", "Moth King has no page any more", "This Unit is an enemy in Fortresses.",
                "<a class=\"button\" href=\"/encyclopedia/words/copper/gamedust\">What a Copper is</a>", "<a class=\"button\" href=\"/units\">Open Units</a>");
        isGone("/encyclopedia/districts/porch", "Porch has no page any more", "The name is still in Endless Legend 2, version 9.9.1.",
                "<a class=\"button\" href=\"/cities?view=districts\">Open Cities</a>");
    }

    @Test
    void aNameThatTheOldSiteMadeUpIsNotPrinted() {
        isGone("/encyclopedia/actions/mukag-light01", "This page is gone", "It showed an entry from the files of the game that we do not show any more.",
                "<a class=\"button\" href=\"/codex\">Open the Codex</a>");
    }

    @ParameterizedTest
    @CsvSource({
            "/encyclopedia/units/lantren,           lantren",
            "/encyclopedia/units/heorn/unit-heorn,  heorn",
            "/units/heorn,                          heorn",
            "/encyclopedia/beakon,                  beakon"})
    void anAddressWithASlipOffersToSearchForItsNameWhenThatFindsSomething(String address, String name) {
        assertThat(get(address)).hasStatus(404);
        PageHead page = pageOf(get(address));
        assertThat(page.title()).isEqualTo("Page not found | Endless Legend 2");
        assertThat(page.listed()).isFalse();
        assertThat(page.content()).contains("<h1>There is no page here</h1>", "<p>The address may have a slip in it.</p>", "<p class=\"way-in\">"
                + "<a class=\"button\" href=\"/codex?view=contents&amp;q=" + name + "\">Search for &quot;" + name + "&quot;</a>"
                + "<a class=\"button\" href=\"/codex\">Open the Codex</a></p>");
    }

    @ParameterizedTest
    @ValueSource(strings = {"/encyclopedia/units/%3Cb%3E", "/encyclopedia/Units/Beacon", "/encyclopedia/units//beacon", "/encyclopedia/units/a_b",
            "/encyclopedia/units/qqqqqqqq"})
    void aNameThatIsNoneOrFindsNothingIsNotRepeated(String address) {
        assertThat(get(address)).hasStatus(404);
        assertThat(pageOf(get(address)).content()).contains("There is no page here").doesNotContain("Search for");
    }
}
