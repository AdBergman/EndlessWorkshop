package ewshop.api;

import static org.assertj.core.api.Assertions.assertThat;

import com.jayway.jsonpath.JsonPath;
import ewshop.testing.AnswerFile;
import ewshop.testing.ApiTest;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

/** What the Codex says about one thing. */
@ApiTest
class CodexControllerTest {
    @Autowired MockMvcTester site;

    @Test
    void theFrontendHasTheAnswers() throws IOException {
        AnswerFile.isUpToDate("thingStatus", "ThingAnswer", "codexTypes", thing("Status_Dazzled").getResponse().getContentAsString());
        AnswerFile.isUpToDate("thingTrait", "ThingAnswer", "codexTypes", thing("Trait_Reed_Flattery").getResponse().getContentAsString());
        AnswerFile.isUpToDate("thingCompanion", "ThingAnswer", "codexTypes", thing("Partner_Hum").getResponse().getContentAsString());
        AnswerFile.isUpToDate("thingAction", "ThingAnswer", "codexTypes", thing("Act_Hush").getResponse().getContentAsString());
        AnswerFile.isUpToDate("thingCouncil", "ThingAnswer", "codexTypes", thing("Council_Oil").getResponse().getContentAsString());
        AnswerFile.isUpToDate("thingPopulation", "ThingAnswer", "codexTypes", thing("Population_Owls").getResponse().getContentAsString());
        AnswerFile.isUpToDate("thingAskedFor", "ThingAnswer", "codexTypes", thing("Status_Dazzled_2").getResponse().getContentAsString());
        AnswerFile.isUpToDate("thingTerm", "ThingAnswer", "codexTypes", thing("GameDust").getResponse().getContentAsString());
    }

    /** The Flash also passes it on, and the Mirror takes it away. What the Flash never does is no cause of the bad kind. */
    @Test
    void aStatusSaysWhatBringsItAndWhoHasThat() {
        assertThat(thing("Status_Dazzled")).hasStatusOk().bodyJson().isStrictlyEqualTo("""
                {
                  "ref": {"kind": "status", "key": "Status_Dazzled", "name": "Dazzled"},
                  "effects": [{"text": [{"text": "While dazzled:"}]}, {"text": [{"text": "-2 Range"}], "under": true}],
                  "status": {
                    "on": "unit", "inBattle": true, "good": false,
                    "ends": [{"when": "at the end of the round", "onlyIf": ["it is not dark"], "on": "itself"}],
                    "noEffectWhile": [{"kind": "status", "key": "Status_Dazzled_2", "name": "Dazzled, badly"}],
                    "immuneWith": [{"kind": "status", "key": "Status_Shaded", "name": "Shaded"}]
                  },
                  "broughtBy": [{
                    "by": {"kind": "ability", "key": "Ability_Flash", "name": "Sudden Flash"},
                    "reaches": ["target", "enemiesBesideDefender"], "lasts": "round",
                    "who": [{"kind": "unit", "key": "Unit_Spark", "name": "Spark",
                             "faction": {"kind": "majorFaction", "key": "Faction_Lantern", "name": "Lantern Guild"}}]
                  }],
                  "spreadBy": [{
                    "by": {"kind": "ability", "key": "Ability_Flash", "name": "Sudden Flash"},
                    "reaches": ["alliesBesideTarget"], "lasts": "round",
                    "who": [{"kind": "unit", "key": "Unit_Spark", "name": "Spark",
                             "faction": {"kind": "majorFaction", "key": "Faction_Lantern", "name": "Lantern Guild"}}]
                  }],
                  "takenAwayBy": [{
                    "by": {"kind": "ability", "key": "Ability_Mirror", "name": "Hand Mirror"},
                    "reaches": ["itself", "alliesBesideIt"],
                    "who": [{"kind": "unit", "key": "Unit_Drifter", "name": "Drifter"}]
                  }]
                }""");
    }

    /** The Owls come from a minor faction, and the Wicks are only of the Lantern Guild, whose number stands there. */
    @Test
    void aPopulationSaysWhatItNeedsAndWhatEnoughOfItBrings() {
        assertThat(thing("Population_Owls")).bodyJson().satisfies(owls -> {
            assertThat(owls).extractingPath("$.people.of.eats.amount").isEqualTo(8);
            assertThat(owls).extractingPath("$.people.baseFoodCost").isEqualTo(80);
            assertThat(owls).extractingPath("$.people.of.collection[*].at").asArray().containsExactly("2", "6");
            assertThat(owls).extractingPath("$.people.otherMeals").asArray().isNotEmpty();
        });
        assertThat(thing("Population_Wicks")).bodyJson().satisfies(wicks -> {
            assertThat(wicks).extractingPath("$.people.of.collection[*].at").asArray().containsExactly("2");
            assertThat(wicks).extractingPath("$.people.otherMeals").asArray().isEmpty();
        });
        assertThat(thing("Status_Dazzled")).bodyJson().doesNotHavePath("$.people");
    }

    @Test
    void aDepositLeadsToItsResourceAndItsExtractor() {
        assertThat(names("Deposit_Honey", "$.brings[*].ref.key")).containsExactlyInAnyOrder("Resource_Honey", "Extractor_Honey");
    }

    /** The first text is for the owner of the City, the other one for everybody else. */
    @Test
    void theGameExplainsOneWordOnlyInAWindow() {
        assertThat(thing("CityWindow_Fortification")).hasStatusOk().bodyJson().isStrictlyEqualTo("""
                {
                  "ref": {"kind": "term", "key": "CityWindow_Fortification", "name": "Shutters"},
                  "text": [{"text": "The Shutters of your City keep the moths out.\\nA closed one costs no Copper.\\nKnock before you open the Shutters of a City."}]
                }""");
    }

    @Test
    void aNotableAndAnEffectSayWhatKindOfCouncilorTheyAre() {
        assertThat(thing("Council_Oil")).bodyJson().extractingPath("$.councilor").isEqualTo("Keeper of the Oil");
        assertThat(thing("Notable_Elder_Marsh")).bodyJson().extractingPath("$.councilor").isEqualTo("Keeper of the Oil");
        assertThat(thing("Trait_Anybody")).bodyJson().doesNotHavePath("$.councilor");
    }

    @Test
    void aNotableSaysFirstWhatOnlyThisCompanionGives() {
        assertThat(thing("Notable_Elder_Marsh")).bodyJson().extractingPath("$.brings[?(@.ref.kind=='partnerEffect')].effects[*].text[0].text").asArray()
                .containsExactly("+1 Warmth", "This Hero is ", "+3 Songs");
    }

    /** The ability itself ends what it gives, so nobody takes it away. */
    @Test
    void whatEndsAStatusByItselfDoesNotTakeItAway() {
        assertThat(thing("Status_Shaded")).bodyJson().doesNotHavePath("$.takenAwayBy").extractingPath("$.status.ends[*].when").asArray()
                .containsExactly("after a hit");
        assertThat(thing("Status_Shaded")).bodyJson().extractingPath("$.takesTheEffectOf[*].name").asArray().containsExactly("Dazzled");
    }

    /**
     * The Lost Trick is of a Hero whom nobody can get, so the bad kind has a cause, and the trick has none that a player would know. What the
     * weather brings is set by the game. Nobody remembers the Forgotten: that it keeps another status off does not mean that anybody has it.
     */
    @ParameterizedTest
    @CsvSource({
            "Status_Forgotten, nothing", "Ability_Lost, notKnown", "Status_Night_Shift,", "Rule_Fog,", "Trait_Anybody,", "Status_Dazzled,",
            "Status_Dazzled_2,", "GameDust,"})
    void whereSomethingComesFromIsSaidEvenWhenNobodyKnows(String key, String origin) {
        if (origin == null) {
            assertThat(thing(key)).hasStatusOk().bodyJson().doesNotHavePath("$.origin");
        } else {
            assertThat(thing(key)).bodyJson().extractingPath("$.origin").isEqualTo(origin);
        }
    }

    @Test
    void whatNoPlayerGetsFromSomebodyHasAReason() {
        assertThat(thing("Status_Night_Shift")).bodyJson().extractingPath("$.status.setByTheGame").isEqualTo(true);
        assertThat(thing("Status_Night_Shift")).bodyJson().extractingPath("$.status.fromMonsoons").isEqualTo(true);
        assertThat(thing("Rule_Fog")).bodyJson().extractingPath("$.ruleOfBattle").isEqualTo(true);
        assertThat(thing("Ability_Flash")).bodyJson().doesNotHavePath("$.ruleOfBattle");
        assertThat(thing("Trait_Anybody")).bodyJson().extractingPath("$.points").isEqualTo(15);
        assertThat(thing("Win_Nap")).bodyJson().extractingPath("$.notInTheStandardGame").isEqualTo(true);
        assertThat(thing("Win_Light")).hasStatusOk().bodyJson().doesNotHavePath("$.notInTheStandardGame");
    }

    /**
     * Only a condition names it, and those that never hold are none. That the Unkind Word brings it to whoever does not have it, is told where it
     * says what brings it.
     */
    @Test
    void aStatusSaysWhichAbilitiesAskForIt() {
        assertThat(names("Status_Dazzled_2", "$.askedForBy[*].words")).containsExactly("If the target has the status Dazzled, badly");
        assertThat(names("Status_Dazzled_2", "$.askedForBy[*].by[*].by.name")).containsExactly("Unkind Word");
        assertThat(names("Status_Dazzled_2", "$.broughtBy[*].by.name")).contains("Unkind Word");
        assertThat(thing("Status_Rumour")).bodyJson().doesNotHavePath("$.askedForBy");
        assertThat(thing("Status_Forgotten")).bodyJson().doesNotHavePath("$.askedForBy");
    }

    /** Only the Wide Hat has the first mark. Two abilities have the other one, and that is a group without a page. */
    @Test
    void aMarkThatOnlyOneThingHasStandsForThisThing() {
        assertThat(names("Ability_Hat", "$.askedForBy[*].words")).containsExactly("If Wide Hat is not on the target");
        assertThat(names("Status_Night_Shift", "$.askedForBy[*].by[*].by.name")).containsExactly("Rumour");
        assertThat(thing("Status_Night_Shift")).bodyJson().doesNotHavePath("$.askedForBy[0].words");
        assertThat(thing("Ability_Bully")).bodyJson().doesNotHavePath("$.askedForBy");
    }

    @Test
    void aBetterAbilityTakesTheLowerOneAway() {
        assertThat(names("Ability_Bully_Low", "$.takenAwayBy[*].by.name")).containsExactly("Unkind Word");
    }

    @Test
    void aTraitSaysWhatCannotBeHadWithIt() {
        assertThat(names("Trait_Reed_Flattery", "$.notWith[*].name")).contains("Polite Nod").doesNotContain("Lamp Loan");
        assertThat(names("Trait_Anybody", "$.notWith[*].name")).contains("A Lost Slipper");
    }

    /** A Lamp Loan asks for the Sweet Talk. A Polite Nod is only for those who do not have it, and that is no need. */
    @Test
    void aTraitSaysWhoHasItAndWhatNeedsIt() {
        assertThat(names("Trait_Reed_Feet", "$.whoHas[*].name")).containsExactly("Reed Folk");
        assertThat(names("Trait_Reed_Flattery", "$.neededBy[*].name")).contains("Lamp Loan").doesNotContain("Polite Nod");
        assertThat(names("Trait_Reed_Flattery", "$.broughtBy[*].by.name")).contains("Twin Mirror");
    }

    @Test
    void anActionATreatyAStanceAndAnEventBringAStatus() {
        assertThat(names("Status_Broth", "$.broughtBy[*].by.name")).contains("Hush").doesNotContain("Wide Hat");
        assertThat(names("Status_Wide_Awake", "$.broughtBy[*].by.name")).contains("Wide Hat", "Wave", "Signal Fire");
        assertThat(names("Status_Rumour", "$.broughtBy[*].when")).containsExactly("signed", "cancelled");
        assertThat(names("Status_Sulk", "$.broughtBy[?(@.stance)].by.name")).containsOnly("Hush");
        assertThat(names("Status_Sulk", "$.broughtBy[?(@.answer)].by.kind")).isNotEmpty().allMatch(kind -> kind.matches("quest|narrativeEvent"));
    }

    /** The Sulk stays for good after a quest, and the event at dusk wakes everybody for three turns only. */
    @Test
    void howLongAStatusStaysCanDependOnWhatBringsIt() {
        assertThat(names("Status_Sulk", "$.broughtBy[?(@.forGood)].by.kind")).isNotEmpty().allMatch(kind -> kind.matches("quest|narrativeEvent"));
        assertThat(names("Status_Wide_Awake", "$.broughtBy[?(@.turns == 3)].by.name")).containsExactly("Wide Hat");
    }

    /** Its tooltip only praises. What the Hero cannot have any more stands elsewhere in the game, and is a loss. */
    @Test
    void aTraitOfAHeroSaysWhatItTakes() {
        assertThat(names("HeroTrait_Drowsy", "$.effects[*].change.how")).containsExactly("takes");
        assertThat(names("HeroTrait_Drowsy", "$.effects[-1:].text[*].text")).contains("Drowsy").last().asString().contains("cannot have a Pillow");
    }

    @Test
    void aFactionGivesWhatItsAffinityGives() {
        assertThat(names("Grudge", "$.broughtBy[*].by.name")).containsExactly("Reed Folk");
        assertThat(thing("Grudge")).bodyJson().extractingPath("$.status.on").isEqualTo("publicOpinion");
    }

    @Test
    void anActionAndAPopulationSayWhatBringsThem() {
        assertThat(names("Action_Dim", "$.broughtBy[*].by.kind")).containsExactly("technology");
        assertThat(names("Population_Toads", "$.broughtBy[*].by.name")).contains("Medal");
    }

    /** What it brings stands there with what that does, if no page of its own says it. */
    @Test
    void anAbilityLeadsToItsStatus() {
        assertThat(names("Ability_Flash", "$.brings[*].ref.name")).containsExactly("Dazzled");
        assertThat(names("Ability_Flash", "$.brings[0].effects[*].text[*].text")).containsExactly("While dazzled:", "-2 Range");
    }

    @Test
    void aWordKnowsWhoseTextsLinkToIt() {
        assertThat(names("GameDust", "$.namedIn[*].name")).contains("Beacon").doesNotContain("Copper");
    }

    @Test
    void thingsWithTheSameNameAreToldApart() {
        assertThat(names("Improvement_Soup", "$.sameName[*].ref.key")).containsExactly("Improvement_Reed_Soup");
        assertThat(names("Improvement_Soup", "$.sameName[*].faction.name")).containsExactly("Reed Folk");
    }

    @Test
    void anOldKeyAnswersWithWhatTookItsPlace() {
        assertThat(thing("District_OldPost")).hasStatusOk().bodyJson().extractingPath("$.ref.key").isEqualTo("District_Post");
        assertThat(thing("Unit_Secret")).hasStatus(404).hasContentType(MediaType.APPLICATION_PROBLEM_JSON);
    }

    private List<String> names(String key, String path) {
        return JsonPath.read(body(key), path);
    }

    private String body(String key) {
        try {
            return thing(key).getResponse().getContentAsString();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    private MvcTestResult thing(String key) {
        return site.get().uri("/api/game/things/{key}", key).exchange();
    }
}
