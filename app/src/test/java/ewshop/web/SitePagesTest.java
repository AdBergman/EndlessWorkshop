package ewshop.web;

import static org.assertj.core.api.Assertions.assertThat;

import com.jayway.jsonpath.JsonPath;
import ewshop.testing.SiteTest;
import java.io.IOException;
import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

/** Which file every address of a page gets, and what the server writes into its head. */
@SiteTest
class SitePagesTest {
    @Autowired MockMvcTester site;

    private PageHead at(String address) {
        var answer = site.get().uri(address).exchange();
        assertThat(answer).hasStatusOk();
        return (PageHead) answer.getRequest().getAttribute(PageHead.IN_REQUEST);
    }

    @ParameterizedTest
    @CsvSource({
            "/, index", "/factions, factions", "/factions?view=else, factions", "/tech/, tech", "/tech?share=b1, tech", "/units?open=Nothing, units",
            "/heroes, heroes", "/cities, cities", "/codex?q=heron, codex", "/codex?view=entry&entry=, codex", "/quests, quests", "/quests/events/, quests",
            "/summary, summary", "/mods, mods", "/info, info"})
    void aSectionIsSentWithTheHeadOfItsFile(String address, String file) {
        assertThat(at(address)).isNull();
        assertThat(site.get().uri(address)).hasForwardedUrl("/" + file + ".html");
    }

    @ParameterizedTest
    @ValueSource(strings = {"/graphics/cog.svg", "/favicon.ico", "/favicon-32x32.png", "/apple-touch-icon.png", "/manifest.json"})
    void whatIsNoPageIsSentAsItIs(String address) {
        assertThat(site.get().uri(address)).hasStatusOk().hasForwardedUrl(null);
    }

    @ParameterizedTest
    @ValueSource(strings = {"/factions/Faction_Reed", "/factions/Faction_Reed/"})
    void aFactionHasItsOwnTitleDescriptionAndAddress(String address) {
        PageHead head = at(address);

        assertThat(site.get().uri(address)).hasForwardedUrl("/factions.html");
        assertThat(head.title()).isEqualTo("Reed Folk · Faction, playstyle and traits | Endless Legend 2");
        assertThat(head.description()).contains("Turns light off.");
        assertThat(head.address()).contains("/factions/Faction_Reed");
        assertThat(head.listed()).isTrue();
    }

    @Test
    void aMinorFactionHasThemToo() {
        assertThat(at("/factions/Minor_Marsh").title()).isEqualTo("Marsh Choir · Minor faction | Endless Legend 2");
        assertThat(at("/factions/Minor_Marsh").description()).contains("Nobody has heard them twice.");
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
    }

    @Test
    void aQuestThatNobodyGetsToIsNotForASearch() {
        assertThat(at("/quests/Story_Reed_1").listed()).isTrue();
        assertThat(at("/quests/Story_Reed_Old").listed()).isFalse();
    }

    /** The browser says the same of the first ones: {@code EntrySeo.test.tsx}. */
    @ParameterizedTest
    @CsvSource(delimiter = '|', textBlock = """
            GameDust            | Copper explained            | Swept up by every wick.
            Status_Dazzled      | Dazzled · Status            | While dazzled: -2 Range.
            Trait_Reed_Flattery | Sweet Talk · Trait          | Look up every word, ability, status, trait and action of Endless Legend 2: what it does, who has it, and what brings it.
            Act_Hush            | Hush · Faction action       | Everybody is quiet.
            Council_Oil         | Oil for All · Council effect | +5 Warm Nights. +3 Copper on Reed Torch. -10% Soup consumption.
            Population_Owls     | Night Owls · Population     | +2 Songs.
            Status_Dazzled_2    | Dazzled, badly · Status     | Look up every word, ability, status, trait and action of Endless Legend 2: what it does, who has it, and what brings it.
            Trait_Choir_1       | Evensong · Marsh Choir Trait | +4 Songs.
            """)
    void anEntryOfTheCodexIsCalledByItsNameAndSaysWhatItDoes(String key, String title, String description) {
        String address = "/codex?view=entry&entry=" + key;
        PageHead head = at(address);

        assertThat(site.get().uri(address)).hasForwardedUrl("/codex.html");
        assertThat(head.title()).isEqualTo(title + " | Endless Legend 2");
        assertThat(head.description()).contains(description);
        assertThat(head.address()).contains(address);
        assertThat(head.listed()).isTrue();
    }

    /** The row is a view of the list, so that keeps the address. What the page opens in another way or not at all has the head of the page. */
    @ParameterizedTest
    @CsvSource(delimiter = '|', textBlock = """
            /units?open=Unit_Heron&faction=Faction_Reed | Heron · Reed Folk Unit | /units
            /heroes?open=Hero_Ember | Ember · Lantern Guild Hero | /heroes
            /tech?open=Tech_Rope | Rope · Technology, Era 1 | /tech
            /cities?open=District_Post&view=districts | Lamp Post · District | /cities
            /factions?view=treaties&open=Treaty_Lamp_Loan | Lamp Loan · Treaty | /factions?view=treaties
            /units?open=GameDust | |
            /units?open=Nothing | |
            """)
    void anOpenRowHasItsOwnTitle(String address, String title, String known) {
        PageHead head = at(address);
        assertThat(head == null ? null : head.title()).isEqualTo(title == null ? null : title + " | Endless Legend 2");
        assertThat(head == null ? null : head.address().orElseThrow()).isEqualTo(known);
    }

    /** The page leads there in the browser. */
    @Test
    void anOldKeyOfADistrictHasTheHeadOfWhatTookItsPlace() {
        assertThat(at("/codex?view=entry&entry=District_OldPost").address()).contains("/codex?view=entry&entry=District_Post");
    }

    @ParameterizedTest
    @CsvSource({"/factions?view=minor,/factions.html", "/factions?view=treaties,/factions.html", "/factions?view=custom,/factions.html",
            "/quests?view=events,/quests.html", "/codex?view=words,/codex.html", "/codex?view=effects,/codex.html", "/codex?view=winning,/codex.html"})
    void aListHasTheWordsOfTheBrowser(String address, String file) throws IOException {
        PageHead head = at(address);

        assertThat(site.get().uri(address)).hasForwardedUrl(file);
        assertThat(head.address()).contains(address);
        assertThat(theWordsOfTheBrowser()).contains("path: \"" + address + "\"", "titled(\"" + head.title().replace(" | Endless Legend 2", "") + "\")",
                "\"" + head.description().orElseThrow() + "\"");
    }

    @Test
    void anEntryAboutWhichTheGameSaysNothingHasTheWordsOfTheCodex() throws IOException {
        assertThat(theWordsOfTheBrowser()).contains("\"" + EntryHeading.OF_THE_CODEX + "\"");
    }

    private static String theWordsOfTheBrowser() throws IOException {
        return Files.readString(Path.of("..", "frontend", "src", "components", "Seo", "routeSeo.ts"));
    }

    /** The html file is sent all the same, for the page says it in the browser too. */
    @ParameterizedTest
    @CsvSource({"/factions/Faction_Moon, faction, /factions.html", "/factions/no-such-thing/, faction, /factions.html",
            "/quests/Story_Moon, quest, /quests.html", "/quests/Story_Moon/Branch_A/step-2, quest, /quests.html",
            "/quests/events/Event_Moon, event, /quests.html", "/quests/events/no%20event/more, event, /quests.html",
            "/codex?view=entry&entry=Ability_Moon, entry, /codex.html"})
    void anUnknownNameIsNotFoundAndNotForASearch(String address, String thing, String file) {
        var answer = site.get().uri(URI.create(address)).exchange();
        PageHead head = (PageHead) answer.getRequest().getAttribute(PageHead.IN_REQUEST);

        assertThat(answer).hasStatus(404).hasForwardedUrl(file);
        assertThat(head.title()).isEqualTo("No such " + thing + " | Endless Legend 2");
        assertThat(head.listed()).isFalse();
        assertThat(head.address()).isEmpty();
    }

    @Test
    void theHeadIsWrittenIntoTheFileThatIsSent() {
        var head = new PageHead("Heron | Endless Legend 2", Optional.of("Flies."), Optional.of("/codex?view=entry&entry=Heron"), true);

        assertThat(site.get().uri("/codex.html").requestAttr(PageHead.IN_REQUEST, head)).hasStatusOk().hasHeader("Cache-Control", "no-cache")
                .bodyText().contains("<title>Heron | Endless Legend 2</title>");
    }
}
