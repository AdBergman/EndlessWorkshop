package ewshop.encyclopedia;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.app.config.FrontendController;
import ewshop.atelier.GameFile;
import ewshop.core.OldQuests;
import ewshop.testing.TestGameFile;
import java.net.URI;
import java.util.Map;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

/** Together with the controller that serves the page, for both have the address /quests. */
class OldQuestLinksTest {
    /** The old site showed the third step for one that nobody can reach. The other old one stands alone. */
    private static final OldQuests OLD = new OldQuests(OldQuests.of(GameFile.read(TestGameFile.create()).quests().quests()).quests(),
            Map.of("Story_Reed_Old", "Story_Reed_3", "Story_Reed_1", "Story_Reed_3", "Quest_Nowhere", "Story_Reed_3"));

    private final MockMvcTester site = MockMvcTester.of(new OldQuestLinks(OLD), new FrontendController(null));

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
            "/quests/Story_Reed_Old,           /quests/Story_Reed_3",
            "/quests/Story_Reed_Old?mode=lore, /quests/Story_Reed_3?mode=lore",
            "/quests?quest=Story_Reed_Old,     /quests/Story_Reed_3",
            "/quests/Quest_Nowhere/Branch_A,   /quests/Story_Reed_3"})
    void whatNoPlayerCanReachLeadsToTheOneThatTheSiteShowedForIt(String old, String today) {
        assertThat(site.get().uri(URI.create(old))).hasStatus(302).hasHeader("Location", today);
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "/quests", "/quests/", "/quests?quest=", "/quests?view=events", "/quests?faction=Faction_Reed", "/quests/Story_Reed_1",
            "/quests/Story_Reed_1/", "/quests/Story_Reed_1?mode=lore", "/quests/Nothing", "/quests/Nothing/Branch_A", "/quests/events/Event_Storm"})
    void everyOtherAddressIsThePage(String address) {
        assertThat(site.get().uri(URI.create(address))).hasStatusOk().hasForwardedUrl("/quests.html");
    }
}
