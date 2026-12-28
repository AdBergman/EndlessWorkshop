package ewshop.atelier;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.core.Approval;
import ewshop.core.Approval.Amount;
import ewshop.core.Approval.ForATime;
import ewshop.core.Approval.Share;
import ewshop.core.Approval.Step;
import ewshop.core.Approval.Vocation;
import ewshop.core.GameData;
import ewshop.core.Ref;
import ewshop.core.Yield;
import ewshop.testing.TestGameFile;
import java.nio.file.Path;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

/** Every number comes from its record. A rule in another form is not known, and that is reported. */
class ApprovalReaderTest {
    private final Path file = TestGameFile.create();

    @Test
    void aStepSaysWhatItChangesInTheCityAndForTheEmpire() {
        assertThat(approval().steps()).containsExactly(
                new Step("Grumpy", 0, 20, List.of(new Share(Yield.Kind.FOOD, -10), new Share(Yield.Kind.INDUSTRY, -10)),
                        List.of(new Share(Yield.Kind.DUST, -5))),
                new Step("Yawning", 20, 70, List.of(), List.of()),
                new Step("Humming", 70, 90, List.of(new Share(Yield.Kind.FOOD, 25), new Share(Yield.Kind.INDUSTRY, 25)),
                        List.of(new Share(Yield.Kind.DUST, 8), new Share(Yield.Kind.INFLUENCE, 8))));
    }

    @Test
    void everybodyGivesSomethingAndSomeTakeApproval() {
        assertThat(approval().vocations()).containsExactly(
                new Vocation("Bakers", false, List.of(new Amount(Yield.Kind.FOOD, 5), new Amount(Yield.Kind.APPROVAL, -4))),
                new Vocation("Poets", false, List.of(new Amount(Yield.Kind.SCIENCE, 3))),
                new Vocation("Sofa Guests", true, List.of(new Amount(Yield.Kind.APPROVAL, -7))));
    }

    @Test
    void theCityCapIsAnotherOneForSomeFactions() {
        Approval.CityCap cap = approval().cityCap();

        assertThat(cap.start()).isEqualTo(2);
        assertThat(cap.first()).isEqualTo(12);
        assertThat(cap.further()).isEqualTo(25);
        assertThat(cap.changes().stream().map(change -> change.era().map(era -> "Era " + era).or(change::gauge).or(() -> change.deed().map(Ref::name))
                .orElse("trait") + " of " + change.factions().stream().map(Ref::name).toList() + ": "
                + change.adds().map(Object::toString).or(() -> change.most().map(most -> "at most " + most)).orElse("no cap")))
                .containsExactlyInAnyOrder("Era 2 of []: 1", "Era 3 of []: 1", "First Light of []: 1", "Oil Level of [Lantern Guild]: no cap",
                        "trait of [Reed Folk]: at most 2", "trait of [Lantern Guild]: -1");
    }

    @Test
    void theGamesOwnLinesSayWhatTakesSome() {
        TestGameFile.change(file, "INSERT INTO tokens (token, print, word, forms)"
                + " VALUES ('PublicOrderColored', 'word', 'Approval', '[\"Approval\"]')");
        TestGameFile.change(file, "UPDATE derived_fields SET value = json_array("
                + "json('{\"kind\": \"propertyEffect\", \"key\": \"Joy\", \"state\": \"rendered\","
                + " \"text\": \"-3 [PublicOrderColored] Approval per Guest\"}'),"
                + "json('{\"kind\": \"propertyEffect\", \"key\": \"Joy\", \"state\": \"rendered\", \"text\": \"+1 [PublicOrderColored] Approval\"}'))"
                + " WHERE field = 'tooltipLines' AND path IN ('PopulationDefinition/Population_Toads.json', 'StatusDefinition/Status_Sulk.json')");
        Approval approval = approval();

        assertThat(approval.losses()).singleElement().satisfies(loss -> {
            assertThat(loss.by().key()).isEqualTo("Population_Toads");
            assertThat(loss.lines()).extracting(line -> line.words().replaceAll(" +", " ")).containsExactly("-3 Approval per Guest");
        });
        assertThat(approval.fromEvents()).as("what stays for good is not for a time").containsExactly(new ForATime(5, List.of(-3)));
    }

    /** Half of the steps would look like all of them. */
    @ParameterizedTest(name = "{0} becomes {1}")
    @CsvSource({"FoodGain, NoiseGain, steps", "SciencePerPopulation, NoisePerPopulation, ",
            "'FoodGain\",\"ToTargetOperation\":4', 'FoodGain\",\"ToTargetOperation\":2', steps",
            "'[10,9,2', '[10,9,3', tooMany", "BaseSettlementApproval, BaseNoise, start"})
    void whatHasAnotherFormIsNotKnown(String old, String now, String lost) {
        TestGameFile.change(file, "UPDATE records SET json = replace(json, ?, ?)", old, now);
        GameData game = GameFile.read(file);

        assertThat(game.approval().steps().isEmpty()).isEqualTo("steps".equals(lost));
        assertThat(game.approval().cityCap().first() == null && game.approval().cityCap().further() == null).isEqualTo("tooMany".equals(lost));
        assertThat(game.approval().start() == null).isEqualTo("start".equals(lost));
        assertThat(game.leftOut()).hasSize(lost == null ? 0 : 1);
    }

    private Approval approval() {
        return GameFile.read(file).approval();
    }
}
