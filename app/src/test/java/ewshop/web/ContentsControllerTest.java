package ewshop.web;

import static java.util.stream.Collectors.toMap;
import static org.assertj.core.api.Assertions.assertThat;

import com.jayway.jsonpath.JsonPath;
import ewshop.testing.AnswerFile;
import ewshop.testing.SiteTest;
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
@SiteTest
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
    }

    @ParameterizedTest
    @CsvSource({"majorFaction, /factions, $.major", "minorFaction, /factions, $.minor", "treaty, /treaties, $.treaties", "unit, /units, $.units",
            "hero, /heroes, $.heroes", "heroSkill, /heroes, $.skills", "equipment, /equipment, $.items", "technology, /technologies, $.technologies",
            "district, /cities, $.districts", "improvement, /cities, $.improvements", "resource, /cities, $.resources",
            "narrativeEvent, /events, $.events", "term, /words, $.words"})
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
                "district", "improvement", "resource", "narrativeEvent", "quest");
        for (Map.Entry<String, Integer> kind : counts().entrySet()) {
            if (!onOtherPages.contains(kind.getKey())) {
                assertThat(JsonPath.<Integer>read(json("/search?kind=" + kind.getKey()), "$.all")).as(kind.getKey()).isEqualTo(kind.getValue());
            }
        }
    }

    /** The texts name Dust more often than anything else that has a word. */
    @Test
    void theWordsToStartWithAreThoseThatTheTextsExplainMostOften() throws IOException {
        assertThat(JsonPath.<List<String>>read(json("/codex"), "$.startWith[*].key")).first().isEqualTo("GameDust");
    }

    @Test
    void theWordsStandByNameWithTheirWholeTexts() throws IOException {
        List<String> names = JsonPath.read(json("/words"), "$.words[*].ref.name");

        assertThat(names).isNotEmpty().isSorted();
    }
}
