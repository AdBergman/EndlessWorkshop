package ewshop.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.InstanceOfAssertFactories.MAP;

import com.jayway.jsonpath.JsonPath;
import ewshop.testing.AnswerFile;
import ewshop.testing.SiteTest;
import java.io.IOException;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

@SiteTest
class TreatiesControllerTest {
    @Autowired MockMvcTester site;
    private String json;

    @BeforeEach
    void askForTheTreaties() throws IOException {
        MvcTestResult answer = site.get().uri("/api/game/treaties").exchange();
        assertThat(answer).hasStatusOk();
        json = answer.getResponse().getContentAsString();
    }

    @Test
    void theFrontendHasThisAnswer() throws IOException {
        AnswerFile.isUpToDate("treaties", "TreatiesAnswer", "factionTypes", json);
    }

    /** One that changes the relation is another kind of record, and a treaty all the same. */
    @Test
    void theTreatiesStandByName() {
        assertThat(JsonPath.<List<String>>read(json, "$.treaties[*].ref.name")).containsExactly("Cold Porridge", "Lamp Loan", "Loud Bell", "Polite Nod");
    }

    /** A line that only names another treaty says nothing. */
    @Test
    void aTreatySaysWhatItDoesAndWhichItEnds() {
        assertThat(JsonPath.<List<String>>read(treaty("Lamp Loan"), "$.effects[*].text[*].text")).containsExactly("+2 Vision on the lamp");
        assertThat(treaty("Lamp Loan")).containsEntry("notCertain", List.of()).containsEntry("ends", List.of());
        assertThat(JsonPath.<List<String>>read(treaty("Cold Porridge"), "$.ends[*].name")).containsExactly("Lamp Loan");
    }

    @Test
    void whatTheFileLeavesOpenIsSaid() {
        assertThat(treaty("Polite Nod")).containsEntry("effects", List.of())
                .containsEntry("notCertain", List.of("How much is not clear from the data."));
        assertThat(treaty("Loud Bell")).containsEntry("notCertain",
                List.of("Not certain if it is possible in a truce: its rule forbids it, but it has a price for that."));
    }

    /** Cold Porridge has a number of turns too, but it does not end after them. The Polite Nod does, and it is also over at once. */
    @Test
    void aTreatySaysWhoSignsItAndHowLongItLasts() {
        assertThat(treaty("Lamp Loan")).containsEntry("signedByBoth", true).containsEntry("turns", 12).doesNotContainKey("truce");
        assertThat(treaty("Polite Nod")).containsEntry("signedByBoth", false).containsEntry("turnsNotKnown", true).doesNotContainKey("turns");
        assertThat(treaty("Loud Bell")).containsEntry("truce", 4).doesNotContainKey("turns");
        assertThat(treaty("Cold Porridge")).containsEntry("notIn", List.of("War", "Truce")).containsEntry("turnsNotKnown", false).doesNotContainKey("turns");
    }

    /** Whose opinion changes, by how much and for how long. */
    @Test
    void aTreatySaysWhatItDoesToPublicOpinion() {
        assertThat(treaty("Cold Porridge")).containsEntry("opinions", List.of(opinion("theirs", 1, -60, 9), opinion("others", 1, -25, 11)));
        assertThat(treaty("Lamp Loan")).containsEntry("opinions", List.of(opinion("both", 1, 7, 10)));
        assertThat(treaty("Polite Nod")).containsEntry("opinions", List.of(opinion("both", 1, 4, 5), opinion("both", 3, 8, 5),
                Map.of("whose", "theirs", "revoked", true, "from", 1, "change", -5, "turns", 9)));
        assertThat(treaty("Loud Bell")).containsEntry("opinions", List.of());
    }

    private static Map<String, Object> opinion(String whose, int from, int change, int turns) {
        return Map.of("whose", whose, "revoked", false, "from", from, "change", change, "turns", turns);
    }

    @Test
    void onlyWhoSurrendersPaysATribute() {
        assertThat(treaty("Loud Bell")).extractingByKey("tribute").asInstanceOf(MAP).containsEntry("base", 60).containsEntry("perPoint", 4)
                .containsEntry("tidefallsPlus", 1).containsEntry("most", 900);
        assertThat(JsonPath.<String>read(treaty("Loud Bell"), "$.tribute.paidIn.key")).isEqualTo("GameDust");
        assertThat(treaty("Cold Porridge")).doesNotContainKey("tribute");
    }

    /** One that nobody has is not there, and neither is one for a treaty that the site does not show. */
    @Test
    void whatMakesTreatiesCheaperHasItsName() {
        assertThat(JsonPath.<List<String>>read(json, "$.discounts[*].from.name")).containsExactly("Wide Awake", "Stare");
        assertThat(JsonPath.<List<Integer>>read(json, "$.discounts[*].percent")).containsExactly(20, 100);
        assertThat(JsonPath.<List<Integer>>read(json, "$.discounts[*].turns")).containsExactly(8);
        assertThat(JsonPath.<List<String>>read(json, "$.discounts[*].only[*].name")).containsExactly("Cold Porridge");
    }

    @Test
    void thePriceOfATreatyStandsInNumbers() {
        Object influence = JsonPath.read(treaty("Loud Bell"), "$.toPropose.paidIn");
        assertThat(influence).asInstanceOf(MAP).containsEntry("key", "GameInfluence");
        assertThat(treaty("Lamp Loan")).containsEntry("toRevoke", Map.of("paidIn", influence, "base", 3, "perOpinion", 0.25, "lowest", 1, "highest", 28, "most", 90,
                "changes", List.of(Map.of("text", "twice as much at night", "factions", List.of()))));
        assertThat(treaty("Cold Porridge")).doesNotContainKey("toRevoke")
                .containsEntry("toPropose", Map.of("paidIn", influence, "base", 7, "perOpinion", 0, "lowest", 7, "highest", 7, "changes", List.of()));
        assertThat(JsonPath.<Integer>read(json, "$.lowestOpinion")).isEqualTo(-100);
        assertThat(JsonPath.<Integer>read(json, "$.highestOpinion")).isEqualTo(100);
    }

    @Test
    void aChangeOfThePriceSaysForWhomItIs() {
        assertThat(JsonPath.<List<String>>read(treaty("Loud Bell"), "$.toPropose.changes[*].factions[*].name")).containsExactly("Owl Court");
    }

    @Test
    void aConditionSaysWhereAnOpinionEndsAndWhatIsNotKnown() {
        Object bell = treaty("Loud Bell");
        assertThat(JsonPath.<List<Integer>>read(bell, "$.conditions[*].belowOpinion")).containsExactly(-30);
        assertThat(JsonPath.<List<Boolean>>read(bell, "$.conditions[*].amountNotKnown")).containsExactly(false, true);
        assertThat(JsonPath.<List<String>>read(bell, "$.conditions[*].text")).last().isEqualTo("your war score is higher than theirs");
    }

    @Test
    void aConditionSaysWhomItAsksAndWhoCanMeetIt() {
        Object loan = treaty("Lamp Loan");
        assertThat(JsonPath.<List<String>>read(loan, "$.conditions[*].text"))
                .containsExactly("you have researched Lamp Lighting", "the other empire does not have the trait Stare");
        assertThat(JsonPath.<List<String>>read(loan, "$.conditions[*].side")).containsExactly("proposer", "other");
        assertThat(JsonPath.<List<Boolean>>read(loan, "$.conditions[*].mustNot")).containsExactly(false, true);
        assertThat(JsonPath.<List<String>>read(loan, "$.conditions[*].thing.name")).containsExactly("Ground Lens", "Stare");
        assertThat(JsonPath.<List<String>>read(loan, "$.conditions[*].factions[*].name")).containsExactly("Owl Court");
        assertThat(JsonPath.<List<String>>read(loan, "$.instead[*].givenBy[*].ref.name")).containsExactly("Twin Mirror", "A Lost Slipper");
        assertThat(JsonPath.<List<Integer>>read(loan, "$.instead[*].givenBy[*].era")).containsExactly(3);
        assertThat(JsonPath.<List<String>>read(loan, "$.instead[*].givenBy[*].factions[*].name")).containsExactly("Lantern Guild", "Reed Folk");
        assertThat(treaty("Lamp Loan")).containsEntry("eitherWay", true);
    }

    private Map<String, Object> treaty(String name) {
        return JsonPath.<List<Map<String, Object>>>read(json, "$.treaties[?(@.ref.name == '" + name + "')]").getFirst();
    }
}
