package ewshop.web;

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

    /** The pact of the Polite Nod has a number of turns too, but it does not end after them. */
    @Test
    void aTreatySaysWhoSignsItAndHowLongItLasts() {
        assertThat(treaty("Lamp Loan")).containsEntry("signedByBoth", true).containsEntry("turns", 12).doesNotContainKey("truce");
        assertThat(treaty("Polite Nod")).containsEntry("signedByBoth", false).doesNotContainKey("turns");
        assertThat(treaty("Loud Bell")).containsEntry("truce", 4).doesNotContainKey("turns");
        assertThat(treaty("Cold Porridge")).containsEntry("notIn", List.of("War", "Truce"));
    }

    @Test
    void thePriceOfATreatyStandsInNumbers() {
        Object influence = JsonPath.read(treaty("Loud Bell"), "$.toPropose.paidIn");
        assertThat(influence).asInstanceOf(MAP).containsEntry("key", "GameInfluence");
        assertThat(treaty("Lamp Loan")).containsEntry("toCancel", Map.of("paidIn", influence, "base", 3, "perOpinion", 0.25, "lowest", 1, "highest", 28, "most", 90,
                "changes", List.of(Map.of("text", "twice as much at night", "factions", List.of()))));
        assertThat(treaty("Cold Porridge")).doesNotContainKey("toCancel")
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
