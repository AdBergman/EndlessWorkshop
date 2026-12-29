package ewshop.api;

import static org.assertj.core.api.Assertions.assertThat;

import com.jayway.jsonpath.JsonPath;
import ewshop.testing.AnswerFile;
import ewshop.testing.SiteTest;
import java.io.IOException;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

/** The invented factions and why they are as they are: {@code game-data/factions.sql}. */
@SiteTest
class FactionsControllerTest {
    private static final String LANTERN = "/Faction_Lantern";
    private static final String REED = "/Faction_Reed";
    private static final String OWL = "/Faction_Owl";
    private static final String MARSH = "/Minor_Marsh";

    @Autowired MockMvcTester site;

    @Test
    void theFrontendHasTheseAnswers() throws IOException {
        AnswerFile.isUpToDate("factions", "FactionsAnswer", "factionTypes", json(""));
        AnswerFile.isUpToDate("factionForms", "FormsAnswer", "factionTypes", json("/forms"));
        AnswerFile.isUpToDate("majorFaction", "MajorFactionAnswer", "factionTypes", json(REED));
        AnswerFile.isUpToDate("minorFaction", "MinorFactionAnswer", "factionTypes", json(MARSH));
    }

    @Test
    void theIndexHasBothKindsWithWhatAChoiceNeeds() throws IOException {
        assertThat(all("", "$.major[*].ref.name")).containsExactly("Lantern Guild", "Owl Court", "Reed Folk");
        assertThat(all("", "$.major[*].archetype")).containsExactly("Neighbours", "Judges", "Neighbours");
        assertThat(all("", "$.major[*].variantOf.name")).containsExactly("Reed Folk");
        assertThat(all("", "$.major[*].startsWith[*].name")).containsExactly("Spark", "Spark", "Rope", "Rope", "Rope");
        assertThat(this.<Integer>all("", "$.major[*].units")).containsExactly(3, 0, 1);
        assertThat(this.<Integer>all("", "$.major[*].heroes")).containsExactly(1, 0, 0);
        assertThat(all("", "$.minor[*].ref.name")).containsExactly("Marsh Choir", "Bog Drummers");
        assertThat(all("", "$.minor[*].temper.name")).containsExactly("Gentle", "Grumpy");
        assertThat(all("", "$.minor[*].summary[*].text")).containsExactly("Nobody has heard them twice.", "Everybody has heard them.");
        assertThat(all("", "$.minor[*].populations[*].ref.name")).containsExactly("Night Owls", "Toads");
        assertThat(all("", "$.minor[*].buildings[*].ref.name")).containsExactly("Long Perch");
        assertThat(all("", "$.minor[*].units[*].name")).isEmpty();
    }

    /** The first of several lines only says what kind of word it is. */
    @Test
    void whatTheGameSaysAboutATemperStandsOnce() throws IOException {
        assertThat(all("", "$.tempers[*].ref.name")).containsExactly("Gentle", "Grumpy");
        assertThat(all("", "$.tempers[0].says[*][*].text")).containsExactly("Opens the door.", "Brings a cup.");
        assertThat(all("", "$.tempers[1].says[*][*].text")).containsExactly("Does not.");
        assertThat(this.<Boolean>all("", "$.tempers[*].attacksFirst")).containsExactly(false, true);
        assertThat(all(MARSH, "$.temper.says[*][*].text")).containsExactly("Opens the door.", "Brings a cup.");
    }

    /** Humming and Tapping do the same. */
    @Test
    void whatEveryMinorFactionSaysAlikeStandsOnce() throws IOException {
        assertThat(all("", "$.sameForAll.joining.prices[*].way")).containsExactly("assimilation", "bribe");
        assertThat(all("", "$.sameForAll.asPartner[*].text[*].text")).containsExactly("+3 Songs");
    }

    /** The Night Owls need six, but a trait of the Lantern Guild makes everybody less shy. */
    @Test
    void aStepSaysWhichFactionsNeedAnotherNumber() throws IOException {
        assertThat(all(MARSH, "$.populations[0].collection[*].at")).containsExactly("2", "6");
        assertThat(all(MARSH, "$.populations[0].collection[0].exceptions[*]")).isEmpty();
        assertThat(all(MARSH, "$.populations[0].collection[1].exceptions[*].at")).containsExactly("5");
        assertThat(all(MARSH, "$.populations[0].collection[1].exceptions[*].factions[*].name")).containsExactly("Lantern Guild");
        assertThat(all(LANTERN, "$.populations[*].collection[*].exceptions[*]")).isEmpty();
    }

    @Test
    void whoCannotBribeOrParleyStandsThere() throws IOException {
        assertThat(all("", "$.winningOver.cannotBribe[*].name")).containsExactly("Owl Court");
        assertThat(all("", "$.winningOver.cannotParley[*].name")).containsExactly("Owl Court");
        assertThat(JsonPath.<String>read(json(""), "$.winningOver.freeBribe.where.name")).isEqualTo("Copper");
        assertThat(all("", "$.winningOver.freeBribe.onlyFor[*].name")).containsExactly("Reed Folk");
    }

    /** The Idle Hum is in a tree that both heroes have. */
    @Test
    void aSkillThatMakesABribeCheaperNamesWhoCanLearnIt() throws IOException {
        assertThat(all("", "$.winningOver.bribeSkills[*].skill.name")).containsExactly("Idle Hum");
        assertThat(all("", "$.winningOver.bribeSkills[*].heroes[*].hero.name")).containsExactly("Ember", "Old Pike");
        assertThat(all("", "$.winningOver.bribeSkills[*].heroes[*].faction.name")).containsExactly("Lantern Guild");
    }

    /** They eat nothing with the first, cost Copper with the second and turn into it with the third. */
    @Test
    void whereThePeopleOfOthersDoNotEatStandsOnce() throws IOException {
        String meals = "$.winningOver.otherMeals";

        assertThat(all("", meals + "[*].faction.name")).containsExactly("Lantern Guild", "Owl Court", "Reed Folk");
        assertThat(all("", meals + "[*].by.name")).containsExactly("Embers", "Moss Beds");
        assertThat(JsonPath.<Map<String, Object>>read(json(""), meals + "[0]")).doesNotContainKeys("paidIn", "into");
        assertThat(JsonPath.<Map<String, Object>>read(json(""), meals + "[1]")).containsKey("paidIn").doesNotContainKeys("by", "into");
        assertThat(JsonPath.<Map<String, Object>>read(json(""), meals + "[2]")).containsKey("into").doesNotContainKey("paidIn");
    }

    /** Both forms of its trait bring Mother Midge. How to get the Elder of the Bog Drummers, the file does not say. */
    @Test
    void anElderComesWithTheTraitsOfAProtectorate() throws IOException {
        assertThat(JsonPath.<Boolean>read(json(MARSH), "$.elder.comesWithIt")).isTrue();
        assertThat(JsonPath.<Boolean>read(json("/Minor_Bog"), "$.elder.comesWithIt")).isFalse();
    }

    @Test
    void theVillagesThatAProtectorateCountsHaveTheWordOfTheGame() throws IOException {
        assertThat(JsonPath.<String>read(json(""), "$.winningOver.countsItsOwn")).isEqualTo("Quiet Villages");
    }

    /** The Heron is the only unit of the Reed Folk, and the Owl Court has none. */
    @Test
    void onlyAVersionSaysWhatIsDifferentInItsUnits() throws IOException {
        assertThat(all(OWL, "$.versions[*].units.onlyThere[*].name")).containsExactly("Heron");
        assertThat(all(REED, "$.versions[*].units")).isEmpty();
    }

    @ParameterizedTest
    @ValueSource(strings = {"/Faction_Moon", "/Unit_Spark", "/faction_reed"})
    void whatIsNoFactionIsNotFound(String key) {
        assertThat(site.get().uri("/api/game/factions" + key)).hasStatus(HttpStatus.NOT_FOUND);
    }

    @Test
    void aFactionSpeaksInTheWordsOfItsScreens() throws IOException {
        Map<String, Object> lantern = JsonPath.read(json(LANTERN), "$");

        assertThat(lantern).containsEntry("quote", "Somebody has to.").containsEntry("affinity", "Bright Side").containsEntry("difficulty", "Mild")
                .containsEntry("archetype", "Neighbours").containsEntry("leader", "Keeper Oda");
        assertThat(all(LANTERN, "$.howItPlays[*].title")).containsExactly("Light", "Oil");
        assertThat(all(LANTERN, "$.summary[*].link.name")).containsExactly("Copper");
    }

    /** "Moody" is for the computer, and no window shows it. None shows "Moss Beds" either, but that one does something. */
    @Test
    void theTraitsStandInTheOrderOfTheGame() throws IOException {
        assertThat(all(REED, "$.traits[*].ref.name"))
                .containsExactly("Born with Rope", "Dark Nights", "Moss Beds", "Whispers", "Cold Feet", "Late Supper");
        assertThat(all(REED, "$.traits[0].gives[*].name")).containsExactly("Rope");
        assertThat(all(REED, "$.playedByTheComputer[*].ref.name")).containsExactly("Moody");
        assertThat(all(REED, "$.playedByTheComputer[*].text[*].text")).containsExactly("Never says why.");
        assertThat(all(OWL, "$.playedByTheComputer[*].ref.name")).isEmpty();
    }

    /** "Adds an effect to Soup Kitchen:" has nothing behind it, so that nobody sees it. */
    @Test
    void whatFollowsAHeadingBelongsUnderIt() throws IOException {
        assertThat(all(REED, "$.traits[3].effects[*].text[0].text"))
                .containsExactly("+2 Ears", "Adds an effect to ", "+1 Whisper per Moth", "+3 Moss on Beds");
        assertThat(this.<Boolean>all(REED, "$.traits[3].effects[*].under")).containsExactly(true);
        assertThat(JsonPath.<Boolean>read(json(REED), "$.traits[3].effects[2].under")).isTrue();
    }

    @Test
    void theFirstArmyCanHaveTheSameUnitTwice() throws IOException {
        assertThat(all(LANTERN, "$.startsWith[*].name")).containsExactly("Spark", "Spark");
        assertThat(all(REED, "$.startsWith[*].name")).isEmpty();
    }

    @Test
    void aGaugeHasItsStepsInOrderWithWhatTheyOpen() throws IOException {
        assertThat(all(LANTERN, "$.gauges[*].name")).containsExactly("Oil Level");
        assertThat(all(LANTERN, "$.gauges[0].text[*].text")).containsExactly("How much is left.");
        assertThat(this.<Integer>all(LANTERN, "$.gauges[0].steps[*].number")).containsExactly(1, 2);
        assertThat(all(LANTERN, "$.gauges[0].steps[*].at")).containsExactly("4", "9");
        assertThat(all(LANTERN, "$.gauges[0].steps[*].opens[*].name")).containsExactly("Signal Fire", "Lighthouse");
        assertThat(all(LANTERN, "$.gauges[0].steps[1].effects[*].text[*].text")).containsExactly("+1 Lamp Cap");
        assertThat(all(REED, "$.gauges[*].name")).isEmpty();
    }

    @Test
    void aGaugeSaysWhatItCountsAndThatAStepCanBeLost() throws IOException {
        assertThat(all(LANTERN, "$.gauges[*].unit")).containsExactly("Jars");
        assertThat(all(LANTERN, "$.gauges[*].lost[*].text")).containsExactly("Somebody spilled it.");
    }

    /** The tooltip of Cold Feet has another amount of Moss than its effect, and leaves out the Damp and where the Songs are lost. */
    @Test
    void aTraitWithAWrongAmountSaysTheRightOne() throws IOException {
        String feet = "$.traits[?(@.ref.name == 'Cold Feet')]";

        assertThat(all(REED, feet + ".effects[*].text[0].text")).containsExactly("Applies Sulking to everybody", "-2 Songs on Beds", "15 Moss per ");
        assertThat(all(REED, feet + ".effects[*].really.amount")).containsExactly("+10 Moss per Boot on Beds, +5 Damp per Boot on Beds");
        assertThat(all(REED, feet + ".effects[*].really.leftOpen")).isEmpty();
        assertThat(JsonPath.<Map<String, Object>>read(json(REED), "$.traits[4].effects[1]")).doesNotContainKey("really");
    }

    /** The line behind it has a hole in the game. */
    @Test
    void aHeadingWithAnAmountOfItsOwnStays() throws IOException {
        String supper = "$.traits[?(@.ref.name == 'Late Supper')]";

        assertThat(all(REED, supper + ".effects[*].text[*].text")).containsExactly("After a late Supper:");
        assertThat(all(REED, supper + ".effects[*].really.of")).isEmpty();
        assertThat(all(REED, supper + ".effects[*].really.amount")).containsExactly("+4 Say per Course");
        assertThat(all(REED, supper + ".effects[*].really.leftOpen")).containsExactly(true);
    }

    @Test
    void aTraitExplainsTheStatusThatItNames() throws IOException {
        assertThat(all(REED, "$.traits[*].statuses[*].ref.name")).containsExactly("Sulking");
        assertThat(all(REED, "$.traits[*].statuses[*].effects[*].text[0].text")).containsExactly("-1 Songs");
    }

    /** Hush and Wave hang on a state that a trait of the Reed Folk sets. Nothing gives the Medal, so no faction has it. */
    @Test
    void anActionBelongsToTheFactionThatIsGivenIt() throws IOException {
        assertThat(all(LANTERN, "$.actions[*].ref.name")).containsExactly("Signal Fire");
        assertThat(all(REED, "$.actions[*].ref.name")).containsExactly("Hush", "Wave");
        assertThat(all(OWL, "$.actions[*].ref.name")).isEmpty();
    }

    @Test
    void anActionSaysWhatItCostsAndHowLongItRests() throws IOException {
        assertThat(all(LANTERN, "$.actions[0].costs[*].amount")).containsExactly("60", "5 × Lamps");
        assertThat(all(LANTERN, "$.actions[0].costs[*].currency.name")).containsExactly("Copper", "Say");
        assertThat(JsonPath.<String>read(json(LANTERN), "$.actions[0].cooldown")).isEqualTo("3");
        assertThat(all(REED, "$.actions[0].costs[*].amount")).containsExactly("12 + 2 × Moths");
        assertThat(all(REED, "$.actions[0].costs[*].currency.name")).containsExactly("Ideas");
        assertThat(all(REED, "$.actions[*].cooldown")).isEmpty();
    }

    /** Wave always costs the same, and what the Lamps of the Signal Fire are, the file does not say. */
    @Test
    void aPriceThatRisesHasItsParts() throws IOException {
        assertThat(this.<Integer>all(REED, "$.actions[*].costs[*].rises.base")).containsExactly(12);
        assertThat(this.<Integer>all(REED, "$.actions[*].costs[*].rises.by[*].amount")).containsExactly(2);
        assertThat(all(REED, "$.actions[*].costs[*].rises.by[*].per")).containsExactly("Moths");
        assertThat(all(LANTERN, "$.actions[*].costs[*].rises.by")).isEmpty();
    }

    /** What a stance does to the price of a building is only one of its lines. */
    @Test
    void aStanceSaysWhatItDoesToThePriceOfAnAction() throws IOException {
        assertThat(this.<Double>all(REED, "$.stances[0].forms[0].actions[?(@.action.name == 'Hush')].priceTimes")).containsExactly(0.5);
        assertThat(all(REED, "$.stances[0].forms[0].actions[?(@.action.name == 'Wave')].priceTimes")).isEmpty();
        assertThat(all(REED, "$.stances[0].forms[1].actions[*].priceTimes")).isEmpty();
    }

    /** Hush leaves a status on a village. What asks for that status comes from Hush, and the Yawns stay with the stance. Wave leaves nothing. */
    @Test
    void whatAStanceDoesThroughAnActionStandsWithTheAction() throws IOException {
        String hush = "$.stances[0].forms[0].actions[?(@.action.name == 'Hush')]";
        String wave = "$.stances[0].forms[0].actions[?(@.action.name == 'Wave')]";

        assertThat(all(REED, hush + ".gives[*].text[*].text")).containsExactly("+3 Naps on Village", "+4 Dreams on Village");
        assertThat(all(REED, hush + ".where")).containsExactly("settlement");
        assertThat(all(REED, wave + ".gives[*].text[*].text")).containsExactly("+2 Hands");
        assertThat(all(REED, wave + ".where")).isEmpty();
        assertThat(all(REED, "$.stances[0].forms[1].actions[*].gives[*].text[*].text")).isEmpty();
    }

    /** What the Big Fire adds to the damage has a line of its own. The game has no word for the fourth number, so nobody could tell what it is. */
    @Test
    void anActionSaysItsNumbersThatItsTextLeavesOut() throws IOException {
        assertThat(all(LANTERN, "$.actions[0].numbers[*].unit")).containsExactly("damage", "range");
        assertThat(this.<Integer>all(LANTERN, "$.actions[0].numbers[*].amount.base")).containsExactly(150, 1);
        assertThat(all(LANTERN, "$.actions[0].numbers[*].amount.by[*].per")).containsExactly("level of the Fire");
        assertThat(all(REED, "$.actions[0].numbers[*].unit")).containsExactly("turns", "percent");
        assertThat(all(REED, "$.actions[0].numbers[*].name")).containsExactly("Length of a Hush", "Chance that somebody snores");
        assertThat(this.<Integer>all(REED, "$.actions[0].numbers[*].amount.base")).containsExactly(5, 100);
        assertThat(this.<Integer>all(REED, "$.actions[0].numbers[*].amount.by[*].amount")).containsExactly(5, -20);
    }

    /** The third level of the Moth House is only for the Owl Court. What the Lantern Guild does grows with nothing. */
    @Test
    void theLevelGoesOnlyAsHighAsTheFactionCanGet() throws IOException {
        assertThat(JsonPath.<Integer>read(json(REED), "$.highestLevel")).isEqualTo(2);
        assertThat(JsonPath.<Map<String, Object>>read(json(LANTERN), "$")).doesNotContainKey("highestLevel");
    }

    /** Written by hand: "+1 Shoes" for a left and a right one, and "+2 Jars" without what is counted. The Laces are right. */
    @Test
    void aLineThatSaysTooLittleSaysTheWholeAmount() throws IOException {
        String shoes = "$.traits[?(@.ref.name == 'New Shoes')].effects[*]";

        assertThat(all(LANTERN, shoes + ".text[*].text")).containsExactly("Comes with:", "+1 Shoes", "+2 Jars", "+4 Laces");
        assertThat(all(LANTERN, shoes + ".really.amount")).containsExactly("+1 Left Shoe, +1 Right Shoe", "+2 Jars per Shelf");
    }

    /** "Three Knocks" leads to the other two quests of its chapter. */
    @Test
    void aChapterSaysWhatComesAfterEachOtherAndWhatOnlyInstead() throws IOException {
        assertThat(all(REED, "$.story.chapters[2].steps[0][*].name")).containsExactly("Three Knocks");
        assertThat(all(REED, "$.story.chapters[2].steps[1][*].name")).containsExactly("Somebody Is There", "Nobody Is There");
    }

    /** The story leads to Hushed before it leads to Loud. A third form of Hushed can never come, and neither can an old copy of a quest. */
    @Test
    void theLaterFormsOfAStanceBelongToTheFirst() throws IOException {
        assertThat(all(REED, "$.stances[*].name")).containsExactly("Hushed", "Loud");
        assertThat(all(REED, "$.stances[0].forms[0].openedBy[*].quest.name")).containsExactly("Lights Out", "Hush Now");
        assertThat(all(REED, "$.stances[0].forms[1].openedBy[*].quest.name")).containsExactly("Hush Now");
        assertThat(this.<Object>all(REED, "$.stances[0].forms[*]")).hasSize(2);
        assertThat(all(REED, "$.stances[1].forms[*].openedBy[*].quest.name")).containsExactly("Lights Out");
        assertThat(all(LANTERN, "$.stances[*].name")).isEmpty();
    }

    /** "Hush Now" asks nothing on its first way, so what was picked before it counts. On its other way the game draws one of two outcomes. */
    @Test
    void aFormSaysWhichAnswerLeadsToIt() throws IOException {
        assertThat(all(REED, "$.stances[0].forms[0].openedBy[*].answer")).containsExactly("Blow it out", "Blow it out");
        assertThat(this.<Boolean>all(REED, "$.stances[0].forms[0].openedBy[*].sometimes")).containsExactly(false, false);
        assertThat(all(REED, "$.stances[0].forms[1].openedBy[*].answer")).containsExactly("Sit in the dark");
        assertThat(this.<Boolean>all(REED, "$.stances[0].forms[1].openedBy[*].sometimes")).containsExactly(true);
    }

    /** A rule without a number is left out, and so is "+0 Dew on Beds" that the game hides. */
    @Test
    void theAffinitySaysWhatItDoesAndWhatTheGameHides() throws IOException {
        assertThat(all(REED, "$.affinityEffects[*].text[*].text"))
                .containsExactly("The Reed Folk cannot shout.", "+2 Songs at Dusk", "+1 Damp if it rains");
        assertThat(all(REED, "$.affinityEffects[?(@.notInTooltip == true)].text[*].text")).containsExactly("+1 Damp if it rains");
    }

    /** The lines of Whispers do not say that it brings Moss. Moss Beds is in no window of the game. */
    @Test
    void aTraitSaysItsHiddenEffectsOnlyWhereItsLinesDoNot() throws IOException {
        assertThat(all(REED, "$.traits[?(@.ref.name == 'Whispers')].effects[?(@.notInTooltip == true)].text[*].text"))
                .containsExactly("+3 Moss on Beds");
        assertThat(all(REED, "$.traits[?(@.ref.name == 'Moss Beds')].effects[?(@.notInTooltip == true)].text[*].text"))
                .containsExactly("+3 Moss on Beds");
        assertThat(all(OWL, "$.traits[?(@.ref.name == 'Stare')].effects[?(@.notInTooltip == true)].text[*].text"))
                .containsExactly("+1 Glare on Perches");
    }

    @Test
    void beforeTheFirstStanceTheGameSaysWhatCannotBeDone() throws IOException {
        assertThat(JsonPath.<String>read(json(REED), "$.beforeTheStances.title")).isEqualTo("Undecided");
        assertThat(all(REED, "$.beforeTheStances.text[*].text")).containsExactly("Nobody may do anything yet.");
        assertThat(JsonPath.<Map<String, Object>>read(json(LANTERN), "$")).doesNotContainKey("beforeTheStances");
    }

    /** The Signal Fire of the Lantern Guild is paid at once. */
    @Test
    void theGameSaysHowAProjectIsPaid() throws IOException {
        assertThat(all(REED, "$.howProjectsArePaid[*].text")).containsExactly("All Ideas of an evening go into it.");
        assertThat(JsonPath.<Map<String, Object>>read(json(LANTERN), "$")).doesNotContainKey("howProjectsArePaid");
    }

    @Test
    void aStanceSaysWhatItDoesAndWhatTheClergyThinksOfEachAction() throws IOException {
        String form = "$.stances[0].forms[0]";

        assertThat(all(REED, form + ".effects[*].text[0].text"))
                .containsExactly("+1 Lamp Cap", "+1 Yawns on Beds", "+2 Yawns where nobody hushes", "-10% Labour cost on ");
        assertThat(all(REED, form + ".actions[*].action.name")).containsExactly("Hush", "Wave");
        assertThat(all(REED, form + ".actions[*].clergy")).containsExactly("Applauded", "Shrugged At");
        assertThat(all(REED, form + ".actions[*].then[*].status.name")).containsExactly("Sulking");
        assertThat(this.<Integer>all(REED, form + ".actions[*].then[*].turns")).containsExactly(4);
        assertThat(all(REED, form + ".actions[*].then[*].on")).containsExactly("settlements");
        assertThat(all(REED, form + ".actions[*].then[*].text[*].text")).containsExactly("It passes.");
        assertThat(all(REED, form + ".actions[*].then[*].effects[*].text[0].text")).containsExactly("-1 Songs");
        assertThat(this.<Double>all(REED, form + ".actions[*].councilEventChance")).containsExactly(0.25);
        assertThat(all(REED, "$.stances[0].forms[1].actions[*].councilEventChance")).isEmpty();
        assertThat(all(REED, "$.stances[1].forms[0].actions[*].clergy")).containsExactly("Frowned Upon", "Applauded");
        assertThat(all(REED, "$.stances[*].forms[*].actions[?(@.forbidden == true)].clergy")).containsExactly("Frowned Upon");
    }

    /** The Ground Lens would lower it too, but the Reed Folk cannot have it. "2 more for each one after the first": without any it is 1. */
    @Test
    void aPriceThatOnlyOneFactionPaysNamesWhatChangesItAndByHowMuch() throws IOException {
        assertThat(all(REED, "$.prices[*].text"))
                .containsExactly("A Reed Torch costs 3 Copper to blow out, and 2 more for each one after the first, but never more than 9.");
        assertThat(this.<Integer>all(REED, "$.prices[*].rises.base")).containsExactly(1);
        assertThat(this.<Integer>all(REED, "$.prices[*].rises.by[*].amount")).containsExactly(2);
        assertThat(this.<Integer>all(REED, "$.prices[*].rises.most")).containsExactly(9);
        assertThat(all(REED, "$.prices[0].changedBy[*].by.name")).containsExactly("Sulking");
        assertThat(all(REED, "$.prices[0].changedBy[*].how")).containsExactly("share");
        assertThat(this.<Double>all(REED, "$.prices[0].changedBy[*].amount")).containsExactly(-0.5);
        assertThat(all(OWL, "$.prices[*].text")).isEmpty();
    }

    /** Its price stands with those that everybody pays, but only the Lantern Guild has a technology for it. */
    @Test
    void whoCanForceATreatyPaysForIt() throws IOException {
        assertThat(all(LANTERN, "$.prices[*].text")).containsExactly("To hold the pen for somebody costs 30 Influence.");
    }

    /** The Handshake names two factions, and the Glare is a word of battles. The Verdict speaks of several Owl Courts. */
    @Test
    void aWordBelongsToTheOnlyFactionThatItsTextNames() throws IOException {
        assertThat(all(REED, "$.terms[*].ref.name")).containsExactly("Murmur");
        assertThat(all(REED, "$.terms[*].text[*].text")).containsExactly("The Reed Folk talk like this near a ", "wick", ".");
        assertThat(all(OWL, "$.terms[*].ref.name")).containsExactly("Verdict");
        assertThat(all(LANTERN, "$.terms[*].ref.name")).isEmpty();
    }

    @Test
    void aSeatThatEveryoneHasIsNotItsOwn() throws IOException {
        assertThat(all(OWL, "$.ownSeats[*].name")).containsExactly("Seat of Dreams");
        assertThat(all(OWL, "$.ownSeats[*].text")).containsExactly("Only the Owl Court can have this seat.");
        assertThat(all(REED, "$.ownSeats[*].name")).isEmpty();
    }

    @Test
    void theUnitsAndHeroesOfAFactionAreShortRows() throws IOException {
        assertThat(all(LANTERN, "$.units[*].ref.name")).containsExactly("Spark", "Beacon", "Lighthouse");
        assertThat(this.<Integer>all(LANTERN, "$.units[*].tier")).containsExactly(0, 1, 2);
        assertThat(this.<Integer>all(LANTERN, "$.units[*].health")).containsExactly(31, 62, null);
        assertThat(this.<Boolean>all(LANTERN, "$.units[*].fromTheStart")).containsExactly(true, false, false);
        assertThat(all(LANTERN, "$.heroes[*].ref.name")).containsExactly("Ember");
        assertThat(this.<Integer>all(LANTERN, "$.heroes[*].health")).containsExactly(120);
        assertThat(all(LANTERN, "$.heroes[0].traits[*].name")).containsExactly("Drowsy", "Warm Home");
    }

    @Test
    void theTechnologiesAndBuildingsThatNobodyElseHasStandByEra() throws IOException {
        assertThat(all(LANTERN, "$.technologies[*].ref.name")).containsExactly("Talking to Owls", "Ground Lens", "Twin Mirror");
        assertThat(this.<Integer>all(LANTERN, "$.technologies[*].era")).containsExactly(2, 3);
        assertThat(all(LANTERN, "$.technologies[0].gives[*].dust")).containsExactly("7 + 3 × Era");
        assertThat(all(LANTERN, "$.technologies[1].opens[*].name")).containsExactly("Beacon");
        assertThat(this.<Integer>all(LANTERN, "$.technologies[*].lowestPrice")).containsExactly(44, 57);
        assertThat(all(REED, "$.buildings[*].ref.name")).containsExactly("Reed Torch", "Soup Kitchen");
        assertThat(all(REED, "$.buildings[1].effects[*].text[0].text")).hasSize(4);
        assertThat(all(REED, "$.technologies[*].sources[*].way")).containsExactly("quest");
        assertThat(all(REED, "$.buildings[*].sources[*].from.name")).containsExactly("Afraid of the Dark");
        assertThat(all(REED, "$.buildings[0].costs[*].currency.name")).containsExactly("Moths");
        assertThat(all(REED, "$.sharedBuildings")).isEmpty();
    }

    /** A people says what one of them has to work as. The Copper is there whatever it does. */
    @Test
    void aGainThatNeedsAKindOfWorkNamesIt() throws IOException {
        assertThat(all("", "$.minor[*].populations[*].work[*]")).containsExactly("Loafers");
    }

    @Test
    void aTechnologySaysWhatItNeedsAndWhatItShutsOut() throws IOException {
        assertThat(all(LANTERN, "$.technologies[2].requires[*].name")).containsExactly("Rope");
        assertThat(all(LANTERN, "$.technologies[*].excludes[*].name")).containsExactly("Twin Mirror", "Ground Lens");
    }

    /** One Reed Torch makes the next one dearer. The game says so among its effects. */
    @Test
    void whatTheNextBuildingOfAKindCostsStandsInItsPriceOnly() throws IOException {
        assertThat(this.<Integer>all(REED, "$.buildings[0].costs[*].grows.by[*].amount")).containsExactly(3);
        assertThat(this.<String>all(REED, "$.buildings[0].effects[*].text[*].text")).noneMatch(text -> text.contains("cost"));
    }

    /** The Reed Folk have a Soup Kitchen of their own, and the two others share one. */
    @Test
    void aBuildingWithTheNameOfAnotherSaysWhatOthersHave() throws IOException {
        assertThat(this.<Integer>all(REED, "$.buildings[*].forOthers.factions")).containsExactly(2);
        assertThat(this.<Boolean>all(REED, "$.buildings[*].forOthers.same")).containsExactly(false);
    }

    @Test
    void theFormsOfABuildingStandWithWhoHasThem() throws IOException {
        assertThat(all("/forms", "$.buildings[*].row.ref.name")).containsExactly("Soup Kitchen", "Soup Kitchen");
        assertThat(all("/forms", "$.buildings[*].factions[*].name")).containsExactlyInAnyOrder("Reed Folk", "Lantern Guild", "Owl Court");
        assertThat(all("/forms", "$.technologies")).isEmpty();
    }

    /** What the page says about a technology or a people would name it only, and the reader would have to look it up. */
    @Test
    void aBuildingThatOthersHaveTooIsToldWhereTheFactionOpensIt() throws IOException {
        assertThat(all(LANTERN, "$.populations[0].collection[*].opens[*].name")).containsExactly("Lamp Post");
        assertThat(all(LANTERN, "$.sharedBuildings[*].ref.name")).containsExactly("Lamp Post");
        assertThat(all(LANTERN, "$.buildings")).isEmpty();
    }

    /**
     * The Soup Kitchen is closed to the Reed Folk too, but they have their own. The Tall Lamp Post is only a level of the Lamp Post. The Long
     * Perch is closed to nobody, but only the Night Owls bring it, and they do not live with the Reed Folk.
     */
    @Test
    void whatMostFactionsCanHaveAndThisOneCannotIsCounted() throws IOException {
        assertThat(JsonPath.<Integer>read(json(REED), "$.cannotHave.count")).isEqualTo(1);
        assertThat(all(REED, "$.cannotHave.buildings[*].name")).containsExactly("Lamp Post");
        assertThat(all(REED, "$.cannotHave.openedByPeoples[*].name")).containsExactly("Long Perch");
        assertThat(all(REED, "$.cannotHave.technologies[*].name")).isEmpty();
        assertThat(JsonPath.<Integer>read(json(LANTERN), "$.cannotHave.count")).isZero();
    }

    /** The Embers come only from an action; the Wicks are there first, and a trait makes them less shy. The Night Owls live with more than one faction. */
    @Test
    void thePeopleOfAFactionAreThoseThatNoOtherCanHave() throws IOException {
        assertThat(all(LANTERN, "$.populations[*].ref.name")).containsExactly("Wicks", "Embers");
        assertThat(all(LANTERN, "$.populations[0].text[*].text")).containsExactly("Thin, and never cold.");
        assertThat(all(LANTERN, "$.populations[0].collection[*].at")).containsExactly("2");
        assertThat(all(LANTERN, "$.populations[*].madeBy[*].name")).containsExactly("Signal Fire");
        assertThat(this.<Integer>all(LANTERN, "$.populations[*].eats.amount")).containsExactly(4);
        assertThat(all(LANTERN, "$.populations[*].eats.of.name")).containsExactly("Soup");
        assertThat(all(LANTERN, "$.populations[*].explainedBy.key")).containsExactly("Trait_Lantern_Embers");
        assertThat(all(REED, "$.populations[*].ref.name")).isEmpty();
        assertThat(all(OWL, "$.populations[*].ref.name")).isEmpty();
    }

    /** At the speed Nap the game chooses by itself. "Barefoot" comes after a failure, and "How to Blow" is a tutorial. */
    @Test
    void theStoryHasItsChaptersAndNotHowItEnds() throws IOException {
        assertThat(all(REED, "$.story.starts[*].speed")).containsExactly("Night");
        assertThat(this.<Integer>all(REED, "$.story.starts[*].turn")).containsExactly(5);
        assertThat(this.<Integer>all(REED, "$.story.chapters[*].number")).containsExactly(1, 2, 3);
        assertThat(all(REED, "$.story.chapters[0].steps[*][*].key")).containsExactly("Story_Reed_1");
        assertThat(all(REED, "$.story.chapters[1].steps[0][*].name")).containsExactly("Bang the Drum", "Hush Now");
        assertThat(this.<Object>all(REED, "$.story.chapters[1].steps[*]")).hasSize(1);
        assertThat(all(REED, "$.story.sideQuests[*].key")).containsExactly("Side_Reed_1");
    }

    @Test
    void aVersionSaysWhatIsDifferentOnBothSides() throws IOException {
        assertThat(all(REED, "$.versions[*].faction.name")).containsExactly("Owl Court");
        assertThat(all(REED, "$.versions[*].onlyHere[*].name")).containsExactly("Dark Nights", "Whispers", "Cold Feet", "Late Supper");
        assertThat(all(REED, "$.versions[*].onlyThere[*].name")).containsExactly("Stare");
        assertThat(this.<Boolean>all(REED, "$.versions[*].isTheOriginal")).containsExactly(false);
        assertThat(this.<Boolean>all(OWL, "$.versions[*].isTheOriginal")).containsExactly(true);
        assertThat(all(LANTERN, "$.versions[*].faction.name")).isEmpty();
    }

    /** Its two traits have the same name and do the same: a player sees it once. */
    @Test
    void whatAMinorFactionGivesToItsAllyStandsOnce() throws IOException {
        assertThat(all(MARSH, "$.alliance[*].traits[*].key")).containsExactly("Trait_Choir_1");
        assertThat(all(MARSH, "$.alliance[*].effects[*].text[0].text")).containsExactly("+4 Songs");
        assertThat(JsonPath.<String>read(json(MARSH), "$.elder.ref.name")).isEqualTo("Mother Midge");
        assertThat(JsonPath.<String>read(json(MARSH), "$.elder.asCouncilor.ref.name")).isEqualTo("Oil for All");
        assertThat(all(MARSH, "$.elder.asCouncilor.effects[*].text[0].text")).containsExactly("+5 Warm Nights", "+3 ", "-10% ");
        assertThat(JsonPath.<String>read(json(MARSH), "$.elder.asPartner.ref.name")).isEqualTo("Humming");
        assertThat(all(MARSH, "$.elder.asPartner.effects[*].text[0].text")).containsExactly("+3 Songs");
        assertThat(all("/Minor_Bog", "$.alliance[*].traits[*].name")).containsExactly("Long Beat", "Short Beat");
        assertThat(JsonPath.<String>read(json("/Minor_Bog"), "$.elder.asPartner.ref.name")).isEqualTo("Tapping");
    }

    /**
     * Every faction is forbidden to have it as a guest, so nothing says what that costs. An event brings its people to the Reed Folk, too, but
     * that does not let them live there with the whole Choir.
     */
    @Test
    void aMinorFactionSaysWhatItCostsAndWhereItsPeopleCanLive() throws IOException {
        assertThat(all(MARSH, "$.joining.prices[*].way")).containsExactly("assimilation", "bribe");
        assertThat(all(MARSH, "$.joining.prices[*].amount"))
                .containsExactly("20 per choir", "(40 + 30 × (Moon - 1) + 10 × songs sung) × mood");
        assertThat(all(MARSH, "$.joining.prices[*].currency.name")).containsExactly("Say", "Copper");
        assertThat(this.<Boolean>all(MARSH, "$.joining.prices[*].eachTurn")).containsExactly(false, false);
        assertThat(all(MARSH, "$.joining.populationFor[*].name")).containsExactly("Lantern Guild", "Owl Court");
        assertThat(all(MARSH, "$.joining.closedBy[*].name")).containsExactly("Whispers");
    }

    /** The first choir is free. Only an answer in a quest gives the Reed Folk their Sweet Talk. */
    @Test
    void thePriceOfAMinorFactionStandsInNumbersWithWhatChangesIt() throws IOException {
        assertThat(this.<Integer>all(MARSH, "$.joining.prices[*].rises.base")).containsExactly(0, 10);
        assertThat(this.<Integer>all(MARSH, "$.joining.prices[*].rises.by[*].amount")).containsExactly(20, 30, 10);
        assertThat(all(MARSH, "$.joining.prices[*].rises.by[*].per")).containsExactly("choir", "Moon", "songs sung");
        assertThat(this.<Boolean>all(MARSH, "$.joining.prices[*].rises.by[*].perEra")).containsExactly(false, true, false);
        assertThat(all(MARSH, "$.joining.prices[*].rises.times")).containsExactly("mood");
        assertThat(all(MARSH, "$.joining.prices[0].changedBy[*].by.name")).containsExactly("Embers");
        assertThat(this.<Number>all(MARSH, "$.joining.prices[*].changedBy[*].times")).containsExactly(0, 0.75, 0.75);
        assertThat(all(MARSH, "$.joining.prices[1].changedBy[*].by.name")).containsExactly("Sweet Talk", "Twin Mirror");
        assertThat(this.<Integer>all(MARSH, "$.joining.prices[1].changedBy[*].era")).containsExactly(3);
        assertThat(all(MARSH, "$.joining.prices[1].changedBy[*].onlyFor[*].name")).containsExactly("Reed Folk", "Lantern Guild");
    }

    /** The trait of the Owl Court takes the seat away that everybody else begins with. Anything Goes is for no faction of the game. */
    @Test
    void whatHoldsForEveryMinorFactionStandsOnce() throws IOException {
        String slots = "$.winningOver.protectorateSlots";
        assertThat(this.<Map<String, Object>>all("", slots + "[0:1]")).singleElement().satisfies(first -> assertThat(first)
                .containsEntry("amount", 1).doesNotContainKeys("by", "era"));
        assertThat(all("", slots + "[0].onlyFor[*].name")).containsExactly("Lantern Guild", "Reed Folk");
        assertThat(all("", slots + "[*].by.name")).containsExactly("Sweet Talk", "Twin Mirror", "First Light");
        assertThat(this.<Integer>all("", slots + "[*].amount")).containsExactly(1, 2, 1, 1);
        assertThat(this.<Integer>all("", slots + "[*].era")).containsExactly(3);
        assertThat(this.<Boolean>all("", slots + "[*].fromTheStart")).containsExactly(true, false, false, false);
        assertThat(all("", slots + "[3].asks[*].text")).containsExactly("Be the first to light 12 Beacons.");
        assertThat(all("", slots + "[3].onlyFor[*].name")).isEmpty();
        assertThat(JsonPath.<Map<String, Object>>read(json(""), "$.winningOver.rebuilding")).containsEntry("amount", "50 per Moon");
        assertThat(this.<Integer>all("", "$.winningOver.rebuilding.rises.by[*].amount")).containsExactly(50);
        assertThat(all("", "$.winningOver.rebuilding.changedBy[*].by.name")).containsExactly("Sweet Talk");
        assertThat(this.<Integer>all("", "$.winningOver.rebuilding.changedBy[*].times")).containsExactly(0);
    }

    @Test
    void thePeopleOfAMinorFactionBringItsBuilding() throws IOException {
        assertThat(this.<Integer>all(MARSH, "$.populations[*].eats.amount")).containsExactly(8);
        assertThat(this.<Integer>all(MARSH, "$.buildings[*].costs[*].amount")).containsExactly(65);
        assertThat(all(MARSH, "$.buildings[*].costs[*].currency.key")).containsExactly("GameIndustry");
        assertThat(all(MARSH, "$.populations[*].ref.name")).containsExactly("Night Owls");
        assertThat(all(MARSH, "$.populations[0].collection[*].opens[*].name")).containsExactly("Long Perch");
        assertThat(all(MARSH, "$.buildings[*].ref.name")).containsExactly("Long Perch");
        assertThat(all(MARSH, "$.buildings[*].sources[*].from.name")).containsExactly("Night Owls");
        assertThat(all(MARSH, "$.buildings[*].givesUnits[*].unit.name")).containsExactly("Drifter");
        assertThat(this.<Integer>all(MARSH, "$.buildings[*].givesUnits[*].amount")).containsExactly(2);
        assertThat(all(MARSH, "$.quests[*].key")).containsExactly("Quest_Marsh_1");
    }

    private <T> List<T> all(String faction, String path) throws IOException {
        return JsonPath.read(json(faction), path);
    }

    private String json(String faction) throws IOException {
        var answer = site.get().uri("/api/game/factions" + faction).exchange();
        assertThat(answer).hasStatusOk();
        return answer.getResponse().getContentAsString();
    }
}
