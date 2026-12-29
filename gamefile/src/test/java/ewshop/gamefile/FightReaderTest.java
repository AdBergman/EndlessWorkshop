package ewshop.gamefile;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.Fight;
import ewshop.domain.Fight.ClassBonus;
import ewshop.domain.Fight.StrikingBack;
import ewshop.domain.Fight.Surrounded;
import ewshop.domain.Fight.Wounded;
import ewshop.domain.GameData;
import ewshop.domain.Ref;
import ewshop.testing.TestGameFile;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

/** Every number comes from the record of its rule. A rule that has changed is not known, and that is reported. */
class FightReaderTest {
    private static final Map<String, Function<Fight, Object>> RULES = Map.ofEntries(Map.entry("strikingBack", Fight::strikingBack),
            Map.entry("higher", Fight::higherDamage), Map.entry("secured", Fight::securedDefense), Map.entry("forest", Fight::forestDefense),
            Map.entry("river", Fight::riverDefense), Map.entry("surrounded", Fight::surrounded), Map.entry("besideEnemy", Fight::besideEnemy),
            Map.entry("defending", Fight::defendingDefense), Map.entry("wounded", Fight::wounded), Map.entry("shield", Fight::guardShield),
            Map.entry("retreat", Fight::retreatHealth), Map.entry("rounds", Fight::mostRounds), Map.entry("commandPost", Fight::commandPostHealth),
            Map.entry("charge", Fight::charge), Map.entry("minorFaction", Fight::minorFactionHealth));

    private final Path file = TestGameFile.create();

    @Test
    void theRulesHoldForEveryUnit() {
        Fight fight = GameFile.read(file).units().fight();

        assertThat(fight.strikingBack()).as("not on a ship").isEqualTo(new StrikingBack(2, 60));
        assertThat(fight.higherDamage()).isEqualTo(12);
        assertThat(fight.securedDefense()).isEqualTo(8);
        assertThat(fight.forestDefense()).isEqualTo(3);
        assertThat(fight.riverDefense()).as("it is taken away").isEqualTo(-4);
        assertThat(fight.surrounded()).isEqualTo(new Surrounded(4, -20));
        assertThat(fight.besideEnemy()).isNotNull().satisfies(beside -> {
            assertThat(beside.damage()).isEqualTo(-25);
            assertThat(beside.classes()).extracting(Ref::name).containsExactly("Torchbearer");
        });
        assertThat(fight.charge()).isNotNull().satisfies(charge -> {
            assertThat(charge.tiles()).isEqualTo(4);
            assertThat(charge.by()).extracting(Ref::name).containsExactly("Torchbearer");
        });
        assertThat(fight.slippingAway()).extracting(Ref::name).containsExactly("Torchbearer");
        assertThat(fight.defendingDefense()).isEqualTo(6);
        assertThat(fight.wounded()).isEqualTo(new Wounded(40, -20, -40));
        assertThat(fight.guardShield()).isEqualTo(50);
        assertThat(fight.retreatHealth()).isEqualTo(30);
        assertThat(fight.commandPostHealth()).isEqualTo(35);
        assertThat(fight.minorFactionHealth()).isEqualTo(90);
        assertThat(fight.mostRounds()).isEqualTo("seven");
        assertThat(fight.outlooks()).containsExactly("Cosy Evening", "Long Night");
    }

    @Test
    void aClassHasABonusAgainstWhoeverHasTheMark() {
        assertThat(GameFile.read(file).units().fight().classBonuses()).satisfiesExactlyInAnyOrder(
                bonus -> {
                    assertThat(bonus.percent()).isEqualTo(9);
                    assertThat(bonus.by()).extracting(Ref::name).containsExactly("Torchbearer");
                    assertThat(bonus.against()).extracting(Ref::name).containsExactly("Torchbearer");
                },
                bonus -> assertThat(bonus.against()).as("Heroes are no class").isEmpty());
    }

    /** The Rod is the one item with such an ability. Against Heroes it says nothing here, as they are no class. */
    @Test
    void anItemHasABonusAgainstAClass() {
        assertThat(GameFile.read(file).units().fight().gearBonuses()).singleElement().satisfies(bonus -> {
            assertThat(bonus.percent()).isEqualTo(9);
            assertThat(bonus.item().name()).isEqualTo("Fishing Rod");
            assertThat(bonus.heroClass()).contains("Fisher");
            assertThat(bonus.against()).extracting(Ref::name).containsExactly("Torchbearer");
        });
    }

    /** The file also says where an ability comes from, and that is another class. */
    @Test
    void aClassHasWhatItsUnitsHave() {
        TestGameFile.change(file, "UPDATE derived_links SET to_path = 'UnitClass_BaseClass_Hero/Class_Torch_Hero.json'"
                + " WHERE path LIKE '%Unit_Heron.json' AND field = 'classAbilities' AND place = '$.class'");

        assertThat(GameFile.read(file).units().fight().classBonuses()).filteredOn(bonus -> !bonus.against().isEmpty()).singleElement()
                .satisfies(bonus -> assertThat(bonus.by()).isEqualTo(bonus.against()).extracting(Ref::key)
                        .contains("Class_Torch", "Class_Torch_Hero"));
    }

    /** It would look like one against Heroes. */
    @Test
    void aBonusAgainstAMarkThatNoClassHasIsLeftOut() {
        TestGameFile.change(file, "DELETE FROM edges WHERE to_path LIKE '%/Tag_Torch.json'");

        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).singleElement().asString().contains("Tag_Torch", "mark of no class");
        assertThat(game.units().fight().classBonuses()).extracting(ClassBonus::against).containsExactly(List.of());
    }

    @ParameterizedTest(name = "{0}: {1}")
    @CsvSource(delimiter = '|', quoteCharacter = '`', value = {
            "strikingBack | %LandUnit.json              | `\"Inverted\":true`          | `\"Inverted\":false`",
            "higher       | %ElevationBonus.json        | `\"ToTargetOperation\":0`    | `\"ToTargetOperation\":4`",
            "secured      | %SecuredPosition%           | DamageReductionFlat          | DamageReductionModifier",
            "forest       | %Forest_Descriptor.json     | `\"RpnOperationStack\":[]`   | `\"RpnOperationStack\":[9]`",
            "river        | %DriedRiver%                | `\"Validations\":[]`         | `\"Validations\":[{\"serializableElementName\":\"Tag_Dry\"}]`",
            "surrounded   | %Encirclement.json          | `[10,10,9,10,1,6,2]`         | `[10,10,9,10,1,7,2]`",
            "besideEnemy  | %BreakRangedDamage.json     | `\"PropertyToFollow\":[]`    | `\"PropertyToFollow\":[\"Army\"]`",
            "defending    | %DefensePosture_1.json      | `{\"RawValue\":6000}`        | ``",
            "wounded      | %Status_Unit_Damaged.json   | `[10,10,9,1,10,2,0]`         | `[]`",
            "retreat      | %UnitPrototype_Unit.json    | BattleRetreatDamage          | BattleRetreatCost",
            "minorFaction | %Tag_Empire_Minor.json      | BattleAttritionDamage        | BattleAttritionCost"})
    void aRuleThatTheSiteDoesNotUnderstandGivesNoNumber(String rule, String record, String old, String changed) {
        TestGameFile.change(file, "UPDATE records SET json = replace(json(json), ?, ?) WHERE path LIKE ?", old, changed, record);

        onlyThisIsNotKnown(rule);
    }

    @ParameterizedTest(name = "{0}: {1}")
    @CsvSource(delimiter = '|', quoteCharacter = '`', value = {
            "shield | UPDATE derived_fields SET value = replace(value, '\"shield\"', '\"song\"')",
            "charge | UPDATE derived_fields SET value = replace(value, '\"TileCount\"', '\"RoundCount\"')",
            "commandPost | UPDATE texts SET text = replace(text, '35%', 'half')",
            "rounds | UPDATE texts SET text = replace(text, 'up to seven', 'some')"})
    void aSentenceOrAnEffectThatIsGoneIsNotKnown(String rule, String change) {
        TestGameFile.change(file, change);

        onlyThisIsNotKnown(rule);
    }

    /** The page has the text of the class and the number of the rule beside each other. */
    @Test
    void aClassWhoseTextSaysSomethingElseIsReported() {
        TestGameFile.change(file, "UPDATE derived_fields SET value = replace(value, 'Loses 25%', 'Loses 35%')");

        assertThat(GameFile.read(file).leftOut()).singleElement().asString().contains("Class_Torch", "beside an enemy");
    }

    private void onlyThisIsNotKnown(String rule) {
        GameData game = GameFile.read(file);

        assertThat(game.leftOut()).isNotEmpty();
        assertThat(RULES).allSatisfy((name, read) ->
                assertThat(Objects.isNull(read.apply(game.units().fight()))).as(name).isEqualTo(name.equals(rule)));
    }
}
