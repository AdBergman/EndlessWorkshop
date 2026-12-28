package ewshop.web;

import static org.assertj.core.api.Assertions.assertThat;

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
        assertThat(JsonPath.<List<String>>read(json, "$.treaties[*].ref.name")).containsExactly("Cold Porridge", "Lamp Loan", "Polite Nod");
    }

    @Test
    void aTreatySaysItsPriceItsRulesAndWhatItDoes() {
        assertThat(treaty("Lamp Loan"))
                .containsEntry("price", "It is free. Cancelling it costs 3 Influence.")
                .containsEntry("onlyIf", "Only if you have researched Lamp Lighting.")
                .containsEntry("notWhile", "Not while at war.");
        assertThat(JsonPath.<List<String>>read(treaty("Lamp Loan"), "$.effects[*].text[*].text")).containsExactly("+2 Vision on the lamp");
        assertThat(treaty("Cold Porridge")).containsEntry("ends", "Proposing it ends your Lamp Loan with the same empire.");
    }

    @Test
    void aRuleThatATreatyDoesNotHaveIsAbsent() {
        assertThat(treaty("Polite Nod")).doesNotContainKeys("onlyIf", "notWhile", "ends").containsEntry("effects", List.of());
    }

    /** The pact of the Polite Nod has a number of turns too, but it does not end after them. */
    @Test
    void aTreatySaysWhoSignsItAndHowLongItLasts() {
        assertThat(treaty("Lamp Loan")).containsEntry("signedByBoth", true).containsEntry("turns", 12);
        assertThat(treaty("Polite Nod")).containsEntry("signedByBoth", false).doesNotContainKey("turns");
        assertThat(treaty("Cold Porridge")).containsEntry("notIn", List.of("War", "Truce"));
    }

    @Test
    void thePriceOfATreatyStandsInNumbersToo() {
        assertThat(treaty("Lamp Loan")).containsEntry("toCancel", Map.of("base", 3, "perOpinion", 0.25, "lowest", 1, "highest", 28, "most", 90,
                "changes", List.of("twice as much at night")));
        assertThat(treaty("Cold Porridge")).doesNotContainKey("toCancel")
                .containsEntry("toPropose", Map.of("base", 7, "perOpinion", 0, "lowest", 7, "highest", 7, "changes", List.of()));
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
