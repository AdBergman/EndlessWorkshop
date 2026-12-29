package ewshop.web;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.GameData;
import ewshop.gamefile.GameFile;
import ewshop.testing.TestGameFile;
import java.net.URI;
import java.util.List;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

/** Together with what answers where nothing stands. */
class OldEncyclopediaLinksTest {
    private static final GameData GAME = GameFile.read(TestGameFile.create());

    private final MockMvcTester site = MockMvcTester.of(List.of(
            new OldEncyclopediaLinks(new Addresses(GAME, AddressesTest.oldAddresses()))), builder -> builder.setControllerAdvice(new UnknownAddresses()).build());

    @ParameterizedTest
    @CsvSource({
            "/encyclopedia/factions/reed-folk,          /factions/Faction_Reed",
            "/encyclopedia/minorfactions/marsh-choir,   /factions/Minor_Marsh",
            "/encyclopedia/quests/lights-out,           /quests/Story_Reed_1",
            "/encyclopedia/districts/tall-lamp-post,    /cities?open=District_Post",
            "/encyclopedia/bonuses/dazzled/status-dazzled-2, /codex?view=entry&entry=Status_Dazzled_2",
            "/encyclopedia/units/beacon/unit-heron,     /units?open=Unit_Heron",
            "/encyclopedia/units/beacon/,               /units?open=Unit_Beacon",
            "/units/beacon,                             /units?open=Unit_Beacon",
            "/units/beacon/,                            /units?open=Unit_Beacon",
            "/abilities/wit-of-old,                     /codex?view=entry&entry=UnitAbility_Hero_IntellectTrad",
            "/encyclopedia,                             /codex",
            "/encyclopedia/,                            /codex",
            "/encyclopedia/units/,                      /units",
            "/encyclopedia/districts,                   /cities?view=districts",
            "/encyclopedia/factions,                    /factions",
            "/encyclopedia/minorfactions/,              /factions?view=minor",
            "/encyclopedia/quests,                      /quests"})
    void anOldLinkLeadsOnInOneStep(String old, String today) {
        assertThat(site.get().uri(old)).hasStatus(301).hasHeader("Location", today).hasHeader("Cache-Control", "no-cache");
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "/encyclopedia/units/ghost", "/encyclopedia/actions/mukag-light01", "/encyclopedia/units/nobody", "/encyclopedia/beacon", "/units/ghost",
            "/encyclopedia/units/%3Cb%3E", "/encyclopedia/units//beacon", "/encyclopedia/units/beacon/more/of-it"})
    void whatIsGoneAndWhatNeverWasIsNotFound(String address) {
        var answer = site.get().uri(URI.create(address)).header("Accept", "text/html").exchange();

        assertThat(answer).hasStatus(404).hasForwardedUrl("/index.html");
        assertThat(((PageHead) answer.getRequest().getAttribute(PageHead.IN_REQUEST)).title()).isEqualTo("Page not found | Endless Legend 2");
    }
}
