package ewshop.application.old;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.Kind;
import ewshop.domain.Ref;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class OldThingsTest {
    private static final Ref FARM = new Ref(Kind.DISTRICT, "District_Farm", "Moth Farm");
    private static final Ref REBUILD = new Ref(Kind.CONSTRUCTION_ACTION, "Build_Again", "Build Again");
    private static final Ref REBUILD_FOR_OWLS = new Ref(Kind.CONSTRUCTION_ACTION, "Build_Again_Owls", "Build Again");

    private final OldThings things = new OldThings(
            Map.of("district-farm", FARM, "quest-old", new Ref(Kind.QUEST, "Quest_Old", "Lamps Out"),
                    "armyactiontypewave", new Ref(Kind.ACTION, "ArmyActionTypeWave", "Wave"),
                    "counciloreffectdefinition-candle07", new Ref(Kind.COUNCILOR_EFFECT, "CouncilorEffectDefinition_Candle07", "Candlelight"),
                    "effect-moth02", new Ref(Kind.PARTNER_EFFECT, "Effect_Moth02", "Humming"),
                    "endgameconditiontypelampslit", new Ref(Kind.VICTORY_CONDITION, "EndGameConditionTypeLampsLit", "Every Lamp Lit"),
                    "endgamevictorypathshine", new Ref(Kind.VICTORY_PATH, "EndGameVictoryPathShine", "The Lit Way")),
            Map.of("district-farm-2", FARM, "quest-old", new Ref(Kind.QUEST, "Quest_New", "Lamps Out")),
            Map.of("moth-farm", List.of(FARM), "build-again", List.of(REBUILD_FOR_OWLS, REBUILD)),
            new OldFactions(List.of(new Ref(Kind.MAJOR_FACTION, "Faction_LastLord", "Last Lords"))));

    @ParameterizedTest
    @CsvSource({
            "Matriarch's Eye, matriarchs-eye", "The Kin’s Fate, the-kins-fate", "Kestaörs, kestaors", "Lair (City Hall), lair-city-hall",
            "UnitAbility_Hero_1, unitability-hero-1", "'  +25% Dust ', 25-dust"})
    void aNameOrAKeyStandsInAnAddressInSmallLettersWithHyphens(String words, String inAddress) {
        assertThat(OldThings.inAddress(words)).isEqualTo(inAddress);
    }

    @ParameterizedTest
    @CsvSource({
            "District_Farm, District_Farm", "district-farm, District_Farm", "District_Farm_2, District_Farm", "Quest_Old, Quest_New",
            "ActionTypeWave, ArmyActionTypeWave", "CouncilorEffect_Candle07, CouncilorEffectDefinition_Candle07",
            "PartnerEffect_Moth02, Effect_Moth02", "VictoryPath_Shine, EndGameVictoryPathShine",
            "VictoryCondition_EndGameDefinition_Standard_LampsLit_04, EndGameConditionTypeLampsLit"})
    void aKeyLeadsToItsThingOrToWhatTookItsPlace(String key, String today) {
        assertThat(things.find(key)).map(Ref::key).contains(today);
    }

    @Test
    void aThingIsItselfAlsoWhenAnotherTookItsPlace() {
        assertThat(things.itself("Quest_Old")).map(Ref::key).contains("Quest_Old");
        assertThat(things.itself("ActionTypeWave")).map(Ref::key).contains("ArmyActionTypeWave");
        assertThat(things.itself("District_Farm_2")).isEmpty();
    }

    @ParameterizedTest
    @CsvSource({"District_Barn", "ActionTypeSleep", "last-lords", "''"})
    void whatNothingHasIsNotFound(String key) {
        assertThat(things.find(key)).isEmpty();
    }

    @Test
    void aFactionIsFoundByItsWordsToo() {
        assertThat(things.faction("last-lords")).map(Ref::key).contains("Faction_LastLord");
    }

    @Test
    void aNameIsEnoughWhenOnlyOneHasIt() {
        assertThat(things.named("moth-farm", "District_Barn")).contains(FARM);
        assertThat(things.named("moth-barn", "District_Barn")).isEmpty();
    }

    @Test
    void ofSeveralWithANameTheKeySaysWhichItWasAVersionOf() {
        assertThat(things.named("build-again", "Build_Again_Reeds")).contains(REBUILD);
        assertThat(things.named("build-again", "Build_Again_Owls_At_Night")).contains(REBUILD_FOR_OWLS);
        assertThat(things.named("build-again", "Build_More")).isEmpty();
    }
}
