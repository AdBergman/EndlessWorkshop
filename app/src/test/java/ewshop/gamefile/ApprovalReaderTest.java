package ewshop.gamefile;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.Approval;
import ewshop.domain.Approval.Amount;
import ewshop.domain.Approval.ForATime;
import ewshop.domain.Approval.Overthrow;
import ewshop.domain.Approval.Share;
import ewshop.domain.Approval.Step;
import ewshop.domain.Approval.Vocation;
import ewshop.domain.GameData;
import ewshop.domain.Ref;
import ewshop.domain.Yield;
import ewshop.testing.TestGameFile;
import java.nio.file.Path;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import tools.jackson.databind.json.JsonMapper;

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
        List<Vocation> vocations = approval().vocations();

        assertThat(vocations).extracting(Vocation::name).containsExactly("Bakers", "Poets", "Sofa Guests");
        assertThat(vocations).extracting(Vocation::whenFull).containsExactly(false, false, true);
        assertThat(vocations).extracting(Vocation::each).containsExactly(List.of(new Amount(Yield.Kind.FOOD, 5), new Amount(Yield.Kind.APPROVAL, -4)),
                List.of(new Amount(Yield.Kind.SCIENCE, 3)), List.of(new Amount(Yield.Kind.APPROVAL, -7)));
    }

    @Test
    void aFactionGetsNothingThatItHasNoUseForAndMoreByItsTraits() {
        assertThat(approval().vocations()).flatExtracting(Vocation::exceptions).singleElement().satisfies(one -> {
            assertThat(one.faction().name()).isEqualTo("Owl Court");
            assertThat(one.each()).containsExactly(new Amount(Yield.Kind.APPROVAL, -4), new Amount(Yield.Kind.DUST, 2));
            assertThat(one.own()).get().satisfies(own -> {
                assertThat(own.people().name()).isEqualTo("Night Owls");
                assertThat(own.approval()).as("for those who bake, and not for the poets").isEqualTo(-2);
            });
        });
    }

    @Test
    void aFactionGetsNothingFromATileBesideWater() {
        assertThat(approval().noneByWater()).extracting(Ref::name).containsExactly("Reed Folk");

        TestGameFile.change(file, "UPDATE records SET json = replace(json, 'InfluenceProduced', 'NoiseProduced') WHERE path LIKE '%/Wet_Feet.json'");
        GameData game = GameFile.read(file);
        assertThat(game.approval().noneByWater()).as("only when it is every yield").isEmpty();
        assertThat(game.leftOut()).singleElement().asString().contains("nothing beside water");
    }

    @Test
    void anOverthrowTakesFromAllCitiesAndGivesSomethingAfterwards() {
        assertThat(approval().overthrow())
                .isEqualTo(new Overthrow(6, 3, List.of(new Share(Yield.Kind.FOOD, -30), new Share(Yield.Kind.SCIENCE, -30)), 45, 8));
    }

    @Test
    void theCityCapIsAnotherOneForSomeFactions() {
        Approval.CityCap cap = approval().cityCap();

        assertThat(cap.start()).isEqualTo(2);
        assertThat(cap.first()).isEqualTo(12);
        assertThat(cap.further()).isEqualTo(25);
        assertThat(cap.changes().stream().map(change -> change.era().map(era -> "Era " + era)
                .or(() -> change.gauge().map(gauge -> gauge.name() + " at " + gauge.at() + " " + gauge.unit().orElseThrow()))
                .or(() -> change.deed().map(deed -> deed.ref().name() + " in Tidefall " + deed.tidefall()))
                .orElse("trait") + " of " + change.factions().stream().map(Ref::name).toList() + ": "
                + change.adds().map(Object::toString).or(() -> change.most().map(most -> "at most " + most)).orElse("no cap")))
                .containsExactlyInAnyOrder("Era 2 of []: 1", "Era 3 of []: 1", "First Light in Tidefall 1 of []: 1",
                        "Oil Level at 4 Jars of [Lantern Guild]: no cap",
                        "trait of [Reed Folk]: at most 2", "trait of [Lantern Guild]: -1");
        assertThat(cap.changes()).flatExtracting(change -> change.territories().stream().toList()).as("beside the City less").containsExactly(1);
    }

    @Test
    void theGamesOwnLinesSayWhatTakesSome() {
        TestGameFile.change(file, "INSERT INTO tokens (token, print, word, forms)"
                + " VALUES ('PublicOrderColored', 'word', 'Approval', '[\"Approval\"]')");
        TestGameFile.change(file, "UPDATE derived_fields SET value = json_array("
                + "json('{\"kind\": \"propertyEffect\", \"key\": \"Joy\", \"state\": \"rendered\","
                + " \"text\": \"-3 [PublicOrderColored] Approval per Guest\"}'),"
                + "json('{\"kind\": \"propertyEffect\", \"key\": \"Joy\", \"state\": \"rendered\", \"text\": \"+1 [PublicOrderColored] Approval\"}'))"
                + " WHERE field = 'tooltipLines' AND path IN ('PopulationDefinition/Population_Toads.json', 'StatusDefinition/Status_Sulk.json',"
                + " 'Descriptor/Effect_Glare.json')");
        Approval approval = approval();

        assertThat(approval.losses()).singleElement().satisfies(loss -> {
            assertThat(loss.by().key()).isEqualTo("Population_Toads");
            assertThat(loss.lines()).extracting(line -> line.words().replaceAll(" +", " ")).containsExactly("-3 Approval per Guest");
        });
        assertThat(approval.fromFactions()).singleElement().satisfies(one -> {
            assertThat(one.faction().name()).isEqualTo("Owl Court");
            assertThat(one.trait().name()).isEqualTo("Stare");
            assertThat(one.lines()).extracting(line -> line.words().replaceAll(" +", " ")).containsExactly("+1 Approval");
        });
        assertThat(approval.takenByEvents()).as("what stays for good is not for a time").containsExactly(new ForATime(5, List.of(-3)));
    }

    /** The site knows the name of the ability only from the file. When it is gone, the trait must not seem to need nothing. */
    @Test
    void whatALibraryNeedsIsReportedWhenTheFileNoLongerSaysIt() {
        TestGameFile.change(file, "INSERT INTO texts (text_key, text) VALUES ('%Library', 'Library')");
        TestGameFile.change(file, "INSERT INTO edges (from_path, json_pointer, to_key)"
                + " VALUES ('StaticDataTooltipDefinition_Game/GameLibrary.json', '/references/RefIds/0/data/Title', '%Library')");
        TestGameFile.change(file, "INSERT INTO tokens (token, print, word, forms) VALUES ('PublicOrderColored', 'word', 'Approval', '[\"Approval\"]')");
        TestGameFile.change(file, "UPDATE derived_fields SET value = json_array(json('{\"kind\": \"propertyEffect\", \"key\": \"Joy\","
                + " \"state\": \"rendered\", \"text\": \"+5 [PublicOrderColored] Approval on Library\"}'))"
                + " WHERE field = 'tooltipLines' AND path = 'Descriptor/Effect_Glare.json'");
        GameData game = GameFile.read(file);

        assertThat(game.approval().fromFactions()).singleElement().satisfies(one -> assertThat(one.first()).get().satisfies(first -> {
            assertThat(first.opener()).isEmpty();
            assertThat(first.stages()).isEmpty();
        }));
        assertThat(game.leftOut()).anyMatch(what -> what.contains("CanEvolveObservatory")).anyMatch(what -> what.contains("tahukLibrary"));
    }

    /** For whom something is, the quest, the hero or the faction behind it says. The Owl Court has no Notable with Candlelight, the Reed Folk no Post. */
    @Test
    void whatRaisesItIsOnlyForThoseWhoCanHaveIt() {
        allSay("+3 [PublicOrderColored] Approval", "Council_Oil", "HeroTrait_Warm_Home", "Trait_Choir_1", "Trait_Choir_2",
                "Status_Sulk", "Trait_Broth", "Population_Toads", "Tech_Lens", "Tech_Mirror");
        allSay("+2 [PublicOrderColored] Approval on Lamp Post", "Council_Candle");
        Approval approval = approval();

        assertThat(approval.gains()).extracting(gain -> gain.by().kind() + " " + gain.by().name() + " for " + names(gain.onlyFor()))
                .containsExactly("councilorEffect Oil for All for [all]", "councilorEffect Candlelight for [Lantern Guild]", "minorFaction Marsh Choir for [all]",
                        "population Toads for [Lantern Guild, Owl Court]", "trait Warm Home for [all]");
        assertThat(approval.technologies()).extracting(one -> one.by().name() + " for " + names(one.onlyFor()))
                .containsExactly("Ground Lens for [Lantern Guild]", "Twin Mirror for [Lantern Guild]");
        assertThat(approval.fromFactions()).extracting(one -> one.faction().name() + ": " + one.trait().name() + " of " + one.quest().map(Ref::name))
                .containsExactly();
        assertThat(approval.losses()).isEmpty();
        assertThat(approval.givenByEvents()).containsExactly(new ForATime(5, List.of(3)));
        assertThat(approval.ofTheirTile()).extracting(Ref::name).containsExactly("Reed Torch");
    }

    /** Half of the steps would look like all of them. */
    @ParameterizedTest(name = "{0} becomes {1}")
    @CsvSource({"InfluenceNet, NoiseNet, steps", "SciencePerPopulation, NoisePerPopulation, ",
            "'FoodGain\",\"ToTargetOperation\":4', 'FoodGain\",\"ToTargetOperation\":2', steps",
            "'[10,9,2', '[10,9,3', tooMany", "BaseSettlementApproval, BaseNoise, start",
            "45000, 45500, overthrow"})
    void whatHasAnotherFormIsNotKnown(String old, String now, String lost) {
        TestGameFile.change(file, "UPDATE records SET json = replace(json, ?, ?)", old, now);
        GameData game = GameFile.read(file);

        assertThat(game.approval().steps().isEmpty()).isEqualTo("steps".equals(lost));
        assertThat(game.approval().cityCap().first() == null && game.approval().cityCap().further() == null).isEqualTo("tooMany".equals(lost));
        assertThat(game.approval().start() == null).isEqualTo("start".equals(lost));
        assertThat(game.approval().overthrow() == null).isEqualTo("overthrow".equals(lost));
        assertThat(game.leftOut()).hasSize(lost == null ? 0 : 1);
    }

    private void allSay(String line, String... keys) {
        TestGameFile.change(file, "INSERT OR IGNORE INTO tokens (token, print, word, forms) VALUES ('PublicOrderColored', 'word', 'Approval', '[\"Approval\"]')");
        TestGameFile.change(file, "DELETE FROM derived_fields WHERE field = 'tooltipLines' AND key IN (SELECT value FROM json_each(?))",
                JsonMapper.shared().writeValueAsString(keys));
        TestGameFile.change(file, "INSERT INTO derived_fields (path, field, value) SELECT path, 'tooltipLines', json_array(json_object("
                + "'kind', 'propertyEffect', 'key', 'Joy', 'state', 'rendered', 'text', ?)) FROM derived_fields kind WHERE field = 'recordKind'"
                + " AND key IN (SELECT value FROM json_each(?))", line, JsonMapper.shared().writeValueAsString(keys));
    }

    private static List<String> names(List<Ref> onlyFor) {
        return onlyFor.isEmpty() ? List.of("all") : onlyFor.stream().map(Ref::name).toList();
    }

    private Approval approval() {
        return GameFile.read(file).approval();
    }
}
