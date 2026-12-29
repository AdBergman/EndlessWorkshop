package ewshop.web;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.application.codex.Codex;
import ewshop.application.old.OldQuests;
import ewshop.domain.GameData;
import ewshop.gamefile.GameFile;
import ewshop.testing.TestGameFile;
import java.net.URI;
import java.util.Map;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

/** Together with the controller that serves the list, for both have the address /quests. */
class QuestPagesTest {
    private static final GameData GAME = GameFile.read(TestGameFile.create());
    /** The old site showed the third step for one that nobody can reach. The other old one stands alone. */
    private static final OldQuests OLD = new OldQuests(OldQuests.of(GAME.quests().quests()).quests(),
            Map.of("Story_Reed_Old", "Story_Reed_3", "Story_Reed_1", "Story_Reed_3", "Quest_Nowhere", "Story_Reed_3"));

    private final MockMvcTester site = MockMvcTester.of(new QuestPages(GAME.quests(), OLD), new SitePages(GAME, Codex.of(GAME), new Addresses(GAME)));

    @ParameterizedTest
    @CsvSource({
            "/quests?quest=Story_Reed_1,                                  /quests/Story_Reed_1",
            "/quests/?quest=Story_Reed_1&mode=strategy&choice=%7B%7D,     /quests/Story_Reed_1",
            "/quests?mode=lore&quest=Story_Reed_1&loreEntry=Story_Reed_3, /quests/Story_Reed_1?mode=lore",
            "/quests?quest=Nothing%2F%7Bx%7D,                             /quests/Nothing%2F%7Bx%7D",
            "/quests/Story_Reed_1/Branch_A/step-2?mode=strategy,          /quests/Story_Reed_1",
            "/quests/Story_Reed_1/Branch_A?mode=lore,                     /quests/Story_Reed_1?mode=lore"})
    void anOldLinkOpensItsQuest(String old, String today) {
        assertThat(site.get().uri(URI.create(old))).hasStatus(302).hasHeader("Location", today);
    }

    @ParameterizedTest
    @CsvSource({
            "/quests/Story_Reed_Old/Branch_A,           /quests/Story_Reed_3",
            "/quests/Story_Reed_Old/Branch_A?mode=lore, /quests/Story_Reed_3?mode=lore",
            "/quests?quest=Story_Reed_Old,              /quests/Story_Reed_3",
            "/quests/Quest_Nowhere,                     /quests/Story_Reed_3"})
    void whatNoPlayerCanReachLeadsToTheOneThatTheSiteShowedForIt(String old, String today) {
        assertThat(site.get().uri(URI.create(old))).hasStatus(302).hasHeader("Location", today);
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "/quests", "/quests/", "/quests?quest=", "/quests?view=events", "/quests?faction=Faction_Reed", "/quests/Story_Reed_1",
            "/quests/Story_Reed_1/", "/quests/Story_Reed_1?mode=lore", "/quests/events", "/quests/events/Event_Storm", "/quests/events/Event_Storm/more"})
    void everyOtherAddressIsThePage(String address) {
        assertThat(site.get().uri(URI.create(address))).hasStatusOk().hasForwardedUrl("/quests.html");
    }
}
