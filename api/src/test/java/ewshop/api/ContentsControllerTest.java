package ewshop.api;

import static java.util.stream.Collectors.toMap;
import static org.assertj.core.api.Assertions.assertThat;

import com.jayway.jsonpath.JsonPath;
import ewshop.testing.AnswerFile;
import ewshop.testing.ApiTest;
import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

/** The front of the Codex and its words. */
@ApiTest
class ContentsControllerTest {
    @Autowired MockMvcTester site;

    private String json(String address) throws IOException {
        MvcTestResult answer = site.get().uri("/api/game" + address).exchange();
        assertThat(answer).hasStatusOk();
        return answer.getResponse().getContentAsString();
    }

    private Map<String, Integer> counts() throws IOException {
        List<Map<String, Object>> kinds = JsonPath.read(json("/codex"), "$.kinds");
        return kinds.stream().collect(toMap(kind -> (String) kind.get("kind"), kind -> (Integer) kind.get("count")));
    }

    @Test
    void theFrontendHasTheseAnswers() throws IOException {
        AnswerFile.isUpToDate("codex", "CodexAnswer", "codexTypes", json("/codex"));
        AnswerFile.isUpToDate("words", "WordsAnswer", "codexTypes", json("/words"));
        AnswerFile.isUpToDate("effects", "EffectsAnswer", "codexTypes", json("/effects"));
        AnswerFile.isUpToDate("traits", "KindAnswer", "codexTypes", json("/codex/rows?kind=trait"));
        AnswerFile.isUpToDate("companions", "KindAnswer", "codexTypes", json("/codex/rows?kind=partnerEffect"));
    }

    /** The Reed Folk's own Soup Kitchen shares the row of the common one. */
    @ParameterizedTest
    @CsvSource({"majorFaction, /factions, $.major", "minorFaction, /factions, $.minor", "treaty, /treaties, $.treaties", "unit, /units, $.units",
            "hero, /heroes, $.heroes", "heroSkill, /heroes, $.skills", "equipment, /equipment, $.items", "technology, /technologies, $.technologies",
            "district, /cities, $.districts", "improvement, /cities, $.improvements[?(@.ref.key!='Improvement_Reed_Soup')]", "resource, /cities, $.resources",
            "narrativeEvent, /events, $.events", "term, /words, $.words",
            "ability, /effects, $.effects[?(@.ref.kind=='ability')]", "activeSkill, /effects, $.effects[?(@.group=='activeSkill')]", "status, /effects, $.effects[?(@.ref.kind=='status')]"})
    void aCountIsTheNumberOfRowsOnThePageWithTheList(String kind, String address, String rows) throws IOException {
        assertThat(counts()).containsEntry(kind, JsonPath.<List<Object>>read(json(address), rows).size());
    }

    @Test
    void theQuestsAreThoseOfTheStoriesAndTheOthers() throws IOException {
        List<Integer> inStories = JsonPath.read(json("/quests"), "$.stories[*].quests");
        List<Object> others = JsonPath.read(json("/quests"), "$.others[*]");

        assertThat(counts()).containsEntry("quest", inStories.stream().mapToInt(Integer::intValue).sum() + others.size());
    }

    /** Whatever has no list of its own is a search for its kind. */
    @Test
    void allOtherCountsAreThoseOfTheSearch() throws IOException {
        Set<String> onOtherPages = Set.of("majorFaction", "minorFaction", "treaty", "unit", "hero", "heroSkill", "equipment", "technology",
                "district", "improvement", "resource", "narrativeEvent", "quest", "ability", "activeSkill", "status");
        for (Map.Entry<String, Integer> kind : counts().entrySet()) {
            if (!onOtherPages.contains(kind.getKey())) {
                assertThat(JsonPath.<Integer>read(json("/search?kind=" + kind.getKey()), "$.all")).as(kind.getKey()).isEqualTo(kind.getValue());
                assertThat(JsonPath.<List<Object>>read(json("/codex/rows?kind=" + kind.getKey()), "$.rows")).as(kind.getKey()).hasSize(kind.getValue());
            }
        }
    }

    @ParameterizedTest
    @CsvSource({"Status_Dazzled, battleStatus", "Ability_Glare, activeSkill", "Ability_Flash, passiveSkill", "Rule_Fog, ruleOfBattle"})
    void anAbilityOrAStatusStandsInItsGroup(String key, String group) throws IOException {
        assertThat(this.<String>ofEffect(key, "group")).containsExactly(group);
    }

    /** What the empires think of each other is a status for the file, and has a list of its own. */
    @Test
    void aReasonOfPublicOpinionIsNotAmongTheEffects() throws IOException {
        assertThat(this.<String>ofEffect("Status_Rumour", "group")).isEmpty();
    }

    /** The Flash would also summon somebody, but by the rules of the game that never happens. The Hat only ends what it gave. */
    @Test
    void whatAnAbilityDoesIsWhatHappens() throws IOException {
        assertThat(this.<List<String>>ofEffect("Ability_Flash", "does")).containsExactly(List.of("damage", "givesStatus"));
        assertThat(this.<List<String>>ofEffect("Ability_Mirror", "does")).containsExactly(List.of("push", "teleport", "takesStatusAway"));
        assertThat(this.<List<String>>ofEffect("Ability_Hat", "does")).containsExactly(List.of("givesStatus"));
        assertThat(this.<List<String>>ofEffect("Status_Dazzled", "does")).isEmpty();
    }

    /** An Elder does nothing himself: he brings an effect in the Council. */
    @Test
    void aRowSaysWhatAThingDoesOrBringsAndWhereItComesFrom() throws IOException {
        String notables = json("/codex/rows?kind=notable");
        assertThat(JsonPath.<List<String>>read(notables, "$.rows[?(@.ref.key=='Notable_Elder_Marsh')].brings[*].kind")).contains("councilorEffect");
        assertThat(JsonPath.<List<String>>read(json("/codex/rows?kind=trait"), "$.rows[?(@.ref.key=='Trait_Rope')].from[*].name")).contains("Lantern Guild");
    }

    /** The page does not open such a row: its name leads to the entry. There only the values for who makes mods may stand besides. */
    @ParameterizedTest
    @CsvSource({"/codex/rows?kind=trait, $.rows", "/words, $.words"})
    void aRowThatSaysAllHasNothingLeftInItsEntry(String address, String rows) throws IOException {
        List<String> keys = JsonPath.read(json(address), rows + "[?(@.saysAll)].ref.key");

        assertThat(keys).isNotEmpty();
        for (String key : keys) {
            assertThat(JsonPath.<Map<String, Object>>read(json("/things/" + key), "$").keySet()).as(key)
                    .isSubsetOf("ref", "faction", "text", "effects", "whoHas", "broughtBy", "brings", "sameName", "inFiles");
        }
    }

    /** A faction of your own can have the last one, and its entry has a link that leads there. */
    @Test
    void aRowDoesNotSayAllWhereItsEntryLeadsFurther() throws IOException {
        List<String> all = JsonPath.read(json("/codex/rows?kind=trait"), "$.rows[?(@.saysAll)].ref.key");
        assertThat(all).contains("Trait_Reed_Crew").doesNotContain("Trait_Anybody");
    }

    /** The Flash brings it, and the Spark has the Flash. */
    @Test
    void whoHasTheAbilityThatBringsAStatusCountsToo() throws IOException {
        assertThat(this.<Map<String, Integer>>ofEffect("Status_Dazzled", "who")).containsExactly(Map.of("ability", 1, "unit", 1));
    }

    private <T> List<T> ofEffect(String key, String part) throws IOException {
        return JsonPath.read(json("/effects"), "$.effects[?(@.ref.key=='" + key + "')]." + part);
    }

    @Test
    void theWordsStandByNameWithTheirWholeTexts() throws IOException {
        List<String> names = JsonPath.read(json("/words"), "$.words[*].ref.name");

        assertThat(names).isNotEmpty().isSorted();
    }

    /** The game has two keys for Grumpy, with the same words. A link to the other one still finds its entry. */
    @Test
    void ofTwoWordsThatLookTheSameTheListHasOne() throws IOException {
        List<String> words = JsonPath.read(json("/words"), "$.words[?(@.ref.name=='Grumpy')].ref.key");

        assertThat(words).containsExactly("GameMinorFactionHostile");
        assertThat(JsonPath.<String>read(json("/things/Moods_Grumpy"), "$.ref.name")).isEqualTo("Grumpy");
    }
}
