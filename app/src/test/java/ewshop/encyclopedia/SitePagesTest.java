package ewshop.encyclopedia;

import static org.assertj.core.api.Assertions.assertThat;

import com.jayway.jsonpath.JsonPath;
import ewshop.core.PageHead;
import ewshop.testing.SiteTest;
import java.io.IOException;
import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

/** What the server writes into the html files of factions, quests, events and five lists. */
@SiteTest
class SitePagesTest {
    @Autowired MockMvcTester site;

    private PageHead at(String address) {
        var answer = site.get().uri(address).exchange();
        assertThat(answer).hasStatusOk();
        return (PageHead) answer.getRequest().getAttribute(PageHead.IN_REQUEST);
    }

    @ParameterizedTest
    @ValueSource(strings = {"/factions/Faction_Reed", "/factions/Faction_Reed/"})
    void aFactionHasItsOwnTitleDescriptionAndAddress(String address) {
        PageHead head = at(address);

        assertThat(site.get().uri(address)).hasForwardedUrl("/factions.html");
        assertThat(head.title()).isEqualTo("Reed Folk · Faction, how it plays | Endless Legend 2");
        assertThat(head.description()).contains("Turns light off.");
        assertThat(head.address()).contains("/factions/Faction_Reed");
        assertThat(head.listed()).isTrue();
        assertThat(head.content()).contains("<h1 id=\"title\">Reed Folk</h1>", "Turns light off.", "<dt>Units</dt>", "href=\"/encyclopedia/");
    }

    @Test
    void aMinorFactionHasThemToo() {
        PageHead head = at("/factions/Minor_Marsh");

        assertThat(head.title()).isEqualTo("Marsh Choir · Minor faction | Endless Legend 2");
        assertThat(head.description()).contains("Nobody has heard them twice.");
        assertThat(head.content()).contains("<h1 id=\"title\">Marsh Choir</h1>", "href=\"/factions?view=minor\"");
    }

    /** One function writes both, so the tab says the same before and after the script. */
    @ParameterizedTest
    @CsvSource({"/quests/Story_Reed_2_Loud,/api/game/quests/Story_Reed_2_Loud", "/quests/events/Event_Storm,/api/game/events/Event_Storm"})
    void aQuestAndAnEventHaveTheHeadingOfTheirAnswer(String address, String answer) throws Exception {
        String json = site.get().uri(answer).exchange().getResponse().getContentAsString();

        PageHead head = at(address);

        assertThat(site.get().uri(address)).hasForwardedUrl("/quests.html");
        assertThat(head.title()).isEqualTo(JsonPath.<String>read(json, "$.heading.title"));
        assertThat(head.description()).contains(JsonPath.<String>read(json, "$.heading.description"));
        assertThat(head.address()).contains(address);
        assertThat(head.content()).contains("<h1 id=\"title\">" + JsonPath.<String>read(json, "$.ref.name") + "</h1>");
    }

    @Test
    void aQuestThatNobodyGetsToIsNotForASearch() {
        assertThat(at("/quests/Story_Reed_1").listed()).isTrue();
        assertThat(at("/quests/Story_Reed_Old").listed()).isFalse();
    }

    @ParameterizedTest
    @CsvSource({"/factions?view=minor,/factions.html,Minor factions", "/factions?view=treaties,/factions.html,Treaties",
            "/factions?view=custom,/factions.html,Custom faction", "/quests?view=events,/quests.html,Events",
            "/codex?view=words,/codex.html,Words", "/codex?view=effects,/codex.html,Abilities and statuses",
            "/codex?view=winning,/codex.html,Winning"})
    void aListHasItsNamesAndTheWordsOfTheBrowser(String address, String file, String name) throws IOException {
        PageHead head = at(address);

        assertThat(site.get().uri(address)).hasForwardedUrl(file);
        assertThat(head.address()).contains(address);
        assertThat(head.content()).contains("<h1 id=\"title\">" + name + "</h1>", "<li>");
        String words = Files.readString(Path.of("..", "frontend", "src", "components", "Seo", "routeSeo.ts"));
        assertThat(words).contains("path: \"" + address + "\"", "titled(\"" + head.title().replace(" | Endless Legend 2", "") + "\")",
                "\"" + head.description().orElseThrow() + "\"");
    }

    @Test
    void thePageAboutWinningSaysThatNoneIsByInfluence() {
        assertThat(at("/codex?view=winning").content()).contains("There is no victory by Influence: none of these ways to win asks for it.");
    }

    @ParameterizedTest
    @ValueSource(strings = {"/factions", "/factions?view=else", "/quests", "/codex", "/codex?q=heron", "/units", "/quests/events", "/quests/events/",
            "/quests/events/Event_Storm/more"})
    void everyOtherAddressKeepsThePageAsItIs(String address) {
        assertThat(at(address)).isNull();
    }

    /** The html file is sent all the same, for the page says it in the browser too. */
    @ParameterizedTest
    @CsvSource({"/factions/Faction_Moon, faction, /factions.html, /factions", "/factions/no-such-thing/, faction, /factions.html, /factions",
            "/quests/Story_Moon, quest, /quests.html, /quests", "/quests/Story_Moon/Branch_A/step-2, quest, /quests.html, /quests",
            "/quests/events/Event_Moon, event, /quests.html, /quests?view=events", "/quests/events/no%20event/more, event, /quests.html, /quests?view=events"})
    void anUnknownNameIsNotFoundAndNotForASearch(String address, String thing, String file, String all) {
        var answer = site.get().uri(URI.create(address)).exchange();
        PageHead head = (PageHead) answer.getRequest().getAttribute(PageHead.IN_REQUEST);

        assertThat(answer).hasStatus(404).hasForwardedUrl(file);
        assertThat(head.title()).isEqualTo("No such " + thing + " | Endless Legend 2");
        assertThat(head.listed()).isFalse();
        assertThat(head.address()).isEmpty();
        assertThat(head.content()).contains("<h1>No " + thing + " has this address</h1>", "href=\"" + all + "\"");
    }

    /** An old link to a quest by its key leads on, whatever view it names. */
    @Test
    void anOldLinkStillLeadsOn() {
        assertThat(site.get().uri("/quests?view=events&quest=Story_Reed_1")).hasStatus3xxRedirection();
    }
}
