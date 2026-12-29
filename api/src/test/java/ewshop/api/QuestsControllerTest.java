package ewshop.api;

import static org.assertj.core.api.Assertions.assertThat;

import com.jayway.jsonpath.JsonPath;
import ewshop.testing.AnswerFile;
import ewshop.testing.SiteTest;
import java.io.IOException;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

@SiteTest
class QuestsControllerTest {
    private static final String REED = "/stories/Faction_Reed";
    private static final String GIVES = "$.answers[0].gives";

    @Autowired MockMvcTester site;

    private String json(String address) throws IOException {
        MvcTestResult answer = site.get().uri("/api/game/quests" + address).exchange();
        assertThat(answer).hasStatusOk();
        return answer.getResponse().getContentAsString();
    }

    private <T> List<T> all(String address, String path) throws IOException {
        return JsonPath.read(json(address), path);
    }

    private <T> T one(String address, String path) throws IOException {
        return JsonPath.read(json(address), path);
    }

    @Test
    void theFrontendHasTheseAnswers() throws IOException {
        AnswerFile.isUpToDate("quests", "QuestsAnswer", "questTypes", json(""));
        AnswerFile.isUpToDate("quest", "QuestAnswer", "questTypes", json("/Story_Reed_1_Next"));
        AnswerFile.isUpToDate("questWithATask", "QuestAnswer", "questTypes", json("/Story_Reed_2_Loud"));
        AnswerFile.isUpToDate("questStory", "QuestStoryAnswer", "questTypes", json(REED));
    }

    @Test
    void whatHasNoStoryOrNoPageIsNotFound() {
        assertThat(site.get().uri("/api/game/quests/Unit_Heron")).hasStatus(HttpStatus.NOT_FOUND);
        assertThat(site.get().uri("/api/game/quests/stories/Minor_Marsh")).hasStatus(HttpStatus.NOT_FOUND);
    }

    @Test
    void theListHasTheStoriesAndWhatBelongsToNone() throws IOException {
        assertThat(this.<String>all("", "$.stories[*].faction.name")).containsExactly("Lantern Guild", "Owl Court", "Reed Folk");
        assertThat(this.<Map<String, Object>>one("", "$.stories[2]")).containsEntry("chapters", 3).containsEntry("quests", 7)
                .containsEntry("choices", 3);
        assertThat(this.<Object>all("", "$.stories[2].begins")).isEqualTo(all(REED, "$.steps[0].answers"));
        assertThat(this.<String>all("", "$.others[*].ref.name"))
                .containsExactly("A Lost Slipper", "A Lost Slipper", "The Third Voice", "The Third Voice");
        assertThat(this.<String>all("", "$.others[*].group")).containsExactly("curiosity", "hero", "village", "village");
        assertThat(this.<String>all("", "$.others[0].answers[0].gives.shown[*].things[*].name")).containsExactly("Sweet Talk");
    }

    /** It tells the story, and nobody needs it to choose. */
    @Test
    void onlyTheQuestItselfHasTheSentenceOfTheStory() throws IOException {
        assertThat(json("/Story_Reed_1")).contains("\"story\":[");
        assertThat(json("") + json(REED)).doesNotContain("\"story\":[");
    }

    /** Its export calls it internal. */
    @Test
    void anOldCopyStillOpensAndSaysThatNobodyGetsThere() throws IOException {
        assertThat(this.<Boolean>one("/Story_Reed_Old", "$.reachable")).isFalse();
        assertThat(json("/Story_Reed_Old")).doesNotContain("\"group\"", "\"place\"");
        assertThat(this.<Boolean>one("/Story_Reed_1", "$.reachable")).isTrue();
    }

    @Test
    void eachQuestSaysWhatBringsIt() throws IOException {
        assertThat(this.<String>one("/Story_Reed_1", "$.group")).isEqualTo("story");
        assertThat(this.<String>one("/Side_Reed_Again", "$.group")).isEqualTo("afterFailure");
        assertThat(this.<String>one("/Side_Reed_1", "$.group")).isEqualTo("curiosity");
        assertThat(this.<String>one("/Side_Reed_2", "$.group")).isEqualTo("hero");
        assertThat(this.<String>one("/Quest_Marsh_1", "$.group")).isEqualTo("village");
        assertThat(this.<String>one("/Tutorial_Reed", "$.group")).isEqualTo("tutorial");
    }

    @Test
    void aVillageSaysWhoGetsItsQuestAndWhatEndsIt() throws IOException {
        assertThat(this.<String>one("/Quest_Marsh_1", "$.minorFaction.name")).isEqualTo("Marsh Choir");
        assertThat(this.<String>all("/Quest_Marsh_1", "$.factions[*].name")).containsExactly("Lantern Guild");
        assertThat(this.<Boolean>one("/Quest_Marsh_1", "$.customFaction")).isTrue();
        assertThat(this.<String>all("/Quest_Marsh_1", "$.endsWhen[?(@.failed == true)].text")).containsExactly("Somebody sings a wrong note");
        assertThat(this.<Object>one("/Quest_Marsh_2", "$.factions")).isNull();
    }

    /** The chapter of the third quest begins again at 1, and only one of its two steps has the name of an answer behind it. */
    @Test
    void aPlaceIsCountedOnTheRoadThatLeadsThere() throws IOException {
        assertThat(this.<Map<String, Object>>one("/Story_Reed_1_Next", "$.place")).containsEntry("chapter", 1).containsEntry("step", 2);
        assertThat(this.<Map<String, Object>>one("/Story_Reed_2_Quiet", "$.place")).containsEntry("chapter", 2).containsEntry("step", 1);
        assertThat(this.<String>all("/Story_Reed_2_Quiet", "$.place.after[*]")).containsExactly("Blow it out");
        assertThat(this.<Map<String, Object>>one("/Story_Reed_3", "$.place")).containsEntry("chapter", 3).containsEntry("step", 1);
        assertThat(this.<String>all("/Story_Reed_3", "$.place.after[*]")).isEmpty();
    }

    @Test
    void theRoadsOfAStoryPartAndMeetAgain() throws IOException {
        assertThat(this.<String>all(REED, "$.steps[*].quest.key")).containsExactly("Story_Reed_1", "Story_Reed_1_Next", "Story_Reed_3");
        assertThat(this.<String>all(REED, "$.steps[1].roads[*].after[*]")).containsExactly("Blow it out", "Hit the drum");
        assertThat(this.<String>all(REED, "$.steps[1].roads[*].steps[*].quest.name")).containsExactly("Hush Now", "Bang the Drum");
        assertThat(this.<String>all(REED, "$.steps[2].roads[*].steps[*].quest.name")).containsExactly("Somebody Is There", "Nobody Is There");
        assertThat(this.<Map<String, Object>>one(REED, "$")).containsEntry("chapters", 3).containsEntry("quests", 7).containsEntry("choices", 3);
        assertThat(this.<String>one("/Story_Reed_1_Next", "$.meets.quest.key")).isEqualTo("Story_Reed_3");
        assertThat(json("/Story_Reed_3")).doesNotContain("\"meets\"");
    }

    /** Whoever sits in the dark sees the morning. After the other answer nothing comes, and it stands first, as in the quest. */
    @Test
    void aRoadCanBeTheEndOfTheStory() throws IOException {
        String lantern = "/stories/Faction_Lantern";
        assertThat(this.<String>all(lantern, "$.steps[*].quest.name")).containsExactly("A Long Evening", "A Longer One");
        assertThat(this.<String>all(lantern, "$.steps[1].answers[*].word")).containsExactly("Feed them", "Sit in the dark");
        assertThat(this.<String>all(lantern, "$.steps[1].roads[*].after[*]")).containsExactly("Feed them", "Sit in the dark");
        assertThat(this.<Object>all(lantern, "$.steps[1].roads[0].steps[*]")).isEmpty();
        assertThat(this.<String>all(lantern, "$.steps[1].roads[1].steps[*].quest.name")).containsExactly("Morning at Last");
        assertThat(this.<String>all("/Story_Lantern_3", "$.place.after[*]")).containsExactly("Sit in the dark");
        assertThat(json("/Story_Lantern_2")).doesNotContain("\"meets\"");
    }

    @Test
    void whoFailsGetsARoadOfHisOwn() throws IOException {
        assertThat(this.<String>all(REED, "$.afterFailure[*].of.quest.name")).containsExactly("Bang the Drum");
        assertThat(this.<String>all(REED, "$.afterFailure[*].steps[*].quest.name")).containsExactly("Barefoot");
        assertThat(this.<String>one("/Story_Reed_2_Loud", "$.answers[0].tasks[0].ifItFails.quest.name")).isEqualTo("Barefoot");
        assertThat(this.<String>all("/Story_Reed_2_Loud", "$.answers[0].tasks[0].failsWhen[*]")).containsExactly("Fails if you turn the light on");
    }

    @Test
    void whereNobodyCanFailNothingComesAfterAFailure() throws IOException {
        assertThat(json("/Quest_Marsh_2")).doesNotContain("\"ifItFails\"");
        assertThat(this.<String>all("/Quest_Marsh_2", "$.answers[0].tasks[0].failsWhen[*]")).isEmpty();
    }

    /** Nobody is asked whether the court takes a break. */
    @Test
    void aStepCanBeLeftOut() throws IOException {
        assertThat(this.<String>all("/stories/Faction_Owl", "$.steps[*].quest.name"))
                .containsExactly("Court Is in Session", "Court Takes a Break", "Court Has Decided");
        assertThat(this.<String>all("/stories/Faction_Owl", "$.steps[?(@.canBeSkipped)].quest.name")).containsExactly("Court Takes a Break");
    }

    /** One of its two events comes on a clear evening and the other one on a cloudy one, so it waits for neither. */
    @Test
    void aQuestThatAnEventBringsSaysWhatItWaitsFor() throws IOException {
        assertThat(this.<Integer>one("/Story_Lantern_2", "$.comes.fromTurn")).isEqualTo(10);
        assertThat(this.<String>one("/Story_Lantern_2", "$.comes.when")).isEqualTo("after the first Tidefall");
        assertThat(this.<String>one("/Story_Lantern", "$.answers[0].tasks[0].leadsTo.quest.name")).isEqualTo("A Longer One");
        assertThat(json("/Story_Lantern")).doesNotContain("\"last\"", "\"comes\"");
    }

    /** The events of the evening wait for each other. The first chapter came without one, so the second waits for nothing but its turn. */
    @Test
    void aLaterChapterWaitsForTheOneBefore() throws IOException {
        assertThat(this.<Integer>one("/Story_Lantern_3", "$.comes.afterChapter.turns")).isEqualTo(5);
        assertThat(this.<Integer>one("/Story_Lantern_3", "$.comes.afterChapter.chapter")).isEqualTo(2);
        assertThat(this.<String>one("/Story_Lantern_3", "$.comes.afterChapter.quest.name")).isEqualTo("A Longer One");
        assertThat(json("/Story_Lantern_2")).doesNotContain("afterChapter");
    }

    /** "Well?" alone would say nothing. A second button is for a case that never comes. The last page of the knocks is only for the Owl Court. */
    @Test
    void aQuestionStandsWithWhatIsSaidBeforeItWhenItIsShort() throws IOException {
        assertThat(this.<String>all("/Story_Reed_1_Next", "$.question[*].text[*].text"))
                .containsExactly("We have come about the light. It has been on all night, and people talk.", "Well?");
        assertThat(this.<String>all("/Story_Reed_3", "$.question[*].text[*].text"))
                .containsExactly("We have come about the light. It has been on all night, and people talk.");
        assertThat(this.<Object>all("/Story_Reed_1", "$.question[*]")).isEmpty();
        assertThat(this.<String>all("/Story_Reed_1_Next", "$.answers[*].word")).containsExactly("Blow it out", "Hit the drum");
    }

    @Test
    void theSameTaskWithAHigherNumberStandsOnce() throws IOException {
        assertThat(this.<Object>all("/Story_Reed_1", "$.answers[0].tasks[*]")).hasSize(1);
        assertThat(this.<Integer>all("/Story_Reed_1", "$.answers[0].tasks[0].numbers[*].number")).containsExactly(3, 5);
        assertThat(this.<Integer>all("/Story_Reed_1", "$.answers[0].tasks[0].numbers[*].turns")).containsExactly(1, 1);
        assertThat(this.<String>all("/Story_Reed_1", "$.answers[0].tasks[0].story[*].text")).containsExactly("Get enough ", "Wicks", " together.");
    }

    @Test
    void aTaskWithNothingToDoSaysWhenItGoesOn() throws IOException {
        assertThat(this.<Boolean>all("/Story_Reed_1_Next", "$.answers[*].tasks[*].atOnce")).containsExactly(true, true);
        assertThat(this.<String>all("/Story_Reed_1_Next", "$.answers[1].tasks[0].when[*]")).containsExactly("if nobody sleeps");
        assertThat(this.<Object>one("/Story_Reed_1_Next", "$.answers[1].tasks[0].objective")).isNull();
    }

    @Test
    void aTaskSaysWhatItAsksForAndWhatThatCosts() throws IOException {
        assertThat(this.<String>one("/Story_Reed_2_Loud", "$.answers[0].tasks[0].action.key")).isEqualTo("Act_Hush");
        assertThat(this.<String>all("/Story_Reed_2_Loud", "$.answers[0].tasks[0].price[*].what")).containsExactly("money", "resource", "units");
        assertThat(this.<String>all("/Story_Reed_2_Loud", "$.answers[0].tasks[0].price[*].of.name")).containsExactly("Copper", "Lamp Oil");
        assertThat(this.<Integer>all("/Story_Reed_2_Loud", "$.answers[0].tasks[0].price[1].amount.by.values[*]")).containsExactly(100, 200, 400);
        assertThat(this.<String>all("/Story_Reed_2_Loud", "$.answers[0].tasks[0].story[*].text")).containsExactly("Give … something for the noise.");
    }

    /** The likely tasks stand first. The mark on the window is a note of the game to itself. */
    @Test
    void theWayOutSaysWhatItIsInsteadOf() throws IOException {
        assertThat(this.<String>all("/Story_Reed_3_Open", "$.answers[0].tasks[*].objective[*].text"))
                .containsExactly("Stand at the door", "Look through the window", "Wait");
        assertThat(this.<String>all("/Story_Reed_3_Open", "$.answers[0].tasks[*].instead")).containsExactly("noPlace");
        assertThat(this.<String>all("/Story_Reed_3_Shut", "$.answers[0].tasks[*].instead")).containsExactly("otherwise");
        assertThat(this.<String>all("/Story_Reed_3_Shut", "$.answers[0].tasks[0].when[*]")).containsExactly("if the Marsh Choir is awake");
        assertThat(this.<Boolean>all("/Story_Reed_3_Shut", "$.answers[0].tasks[*].last")).containsExactly(true, true);
    }

    @Test
    void whatDependsOnTheTaskStandsWithTheTask() throws IOException {
        assertThat(this.<String>all("/Story_Reed_3_Open", "$.answers[0].tasks[*].gives.shown[*].sort"))
                .containsExactly("army", "amount", "otherArmy");
        assertThat(this.<Boolean>all("/Story_Reed_3_Open", "$.answers[0].tasks[*].gives.shown[*].gain")).containsExactly(true, false);
        assertThat(this.<Integer>one("/Story_Reed_3_Open", "$.answers[0].tasks[2].gives.shown[0].more")).isEqualTo(2);
        assertThat(this.<Object>all("/Story_Reed_3_Open", "$.answers[*].gives")).isEmpty();
        assertThat(this.<Object>all("/Story_Reed_2_Loud", "$.answers[*].tasks[*].gives")).isEmpty();
    }

    /** Wide Awake is a good thing, and one of its lines takes naps away. Somebody else decides what a sign means. */
    @Test
    void whetherAStatusIsGoodIsNotReadFromItsNumbers() throws IOException {
        assertThat(this.<String>all("/Story_Reed_2_Loud", GIVES + ".shown[?(@.sort == 'status')].things[0].name"))
                .containsExactly("Sulking", "Wide Awake");
        assertThat(this.<Boolean>all("/Story_Reed_2_Loud", GIVES + ".shown[?(@.sort == 'status')].gain")).containsExactly(false, true);
        assertThat(this.<String>all("/Story_Reed_2_Loud", GIVES + ".shown[?(@.mixed)].things[0].name")).containsExactly("Wide Awake");
        assertThat(this.<Integer>all("/Story_Reed_2_Loud", GIVES + ".shown[?(@.sort == 'status')].turns")).containsExactly(3, 8);
    }

    /** That the lines hold while the status is active goes without saying. */
    @Test
    void whatIsCutOffIsNeverALoss() throws IOException {
        assertThat(this.<String>all("/Story_Reed_2_Loud", GIVES + ".shown[1].does[*].text[0].text"))
                .containsExactly("+4 Songs", "-2 Naps", "+1 Yawns", "-1 Beds");
        assertThat(this.<Integer>one("/Story_Reed_2_Loud", GIVES + ".shown[1].moreLines")).isEqualTo(1);
    }

    /** The Firefly is a pet, and every Hero can have one. */
    @Test
    void anItemSaysWhichHeroesAloneCanWearIt() throws IOException {
        assertThat(this.<Map<String, String>>one("/Story_Reed_2_Loud", GIVES + ".shown[2].wornOnlyBy")).isEqualTo(Map.of("Equipment_Rod", "Fisher"));
    }

    /** Aunt Candle has no page where the rest could stand. */
    @Test
    void whatHasNoPageSaysEverythingHere() throws IOException {
        assertThat(this.<String>all("/Story_Reed_3", "$.answers[1].gives.shown[3].does[*].text[0].text"))
                .containsExactly("+1 Songs", "+1 Naps", "+1 Moss", "+1 Beds", "+50% Soup consumption");
        assertThat(this.<Map<String, Object>>one("/Story_Reed_3", "$.answers[1].gives.shown[3]"))
                .containsEntry("mixed", true).doesNotContainKey("moreLines");
    }

    /** "When it rains:" only says when. The Sweet Talk has no lines. */
    @Test
    void aTraitIsAGainWhereAllItsLinesAre() throws IOException {
        assertThat(this.<String>all("/Quest_Marsh_2", GIVES + ".shown[?(@.sort == 'trait')].things[0].name"))
                .containsExactly("Broth for All", "Fasting");
        assertThat(this.<Boolean>all("/Quest_Marsh_2", GIVES + ".shown[?(@.sort == 'trait')].gain")).containsExactly(true, false);
        assertThat(this.<Boolean>all("/Side_Reed_1", GIVES + ".shown[?(@.sort == 'trait')].gain")).isEmpty();
    }

    /** The Owl Court never eats, and Twin Mirror is only open to the Lantern Guild. */
    @Test
    void whatChangesNothingForAFactionSaysSo() throws IOException {
        assertThat(this.<String>all("/Quest_Marsh_2", GIVES + ".shown[?(@.sort == 'technology')].noUseFor[*].name"))
                .containsExactlyInAnyOrder("Owl Court", "Reed Folk");
        assertThat(this.<String>all("/Quest_Marsh_2", GIVES + ".shown[?(@.sort == 'status')].noUseFor[*].name")).containsExactly("Owl Court");
        assertThat(this.<Object>all("/Story_Reed_2_Loud", GIVES + ".shown[*].noUseFor[*]")).isEmpty();
    }

    @Test
    void whatTheReedFolkAndAllOthersGetEverybodyGets() throws IOException {
        assertThat(this.<Integer>all("/Quest_Marsh_2", GIVES + ".shown[?(@.sort == 'amount')].amount.value")).containsExactly(20, 4);
        assertThat(this.<Object>all("/Quest_Marsh_2", GIVES + ".shown[?(@.amount.value == 20)].onlyIf")).isEmpty();
    }

    /** "If you have a trait the game does not name" would help nobody. */
    @Test
    void aConditionAboutSomethingWithoutANameHasNoWords() throws IOException {
        assertThat(this.<Map<String, Object>>all("/Quest_Marsh_2", GIVES + ".shown[*].onlyIf")).singleElement().asString()
                .contains("had=true").doesNotContain("text");
    }

    @Test
    void aStatusWithoutANameThatEndsWithTheTaskIsLeftOut() throws IOException {
        assertThat(this.<Object>all("/Quest_Marsh_2", GIVES + ".notShown[*]")).isEmpty();
    }

    @Test
    void aHeroOfTheWorldStandsWithHisName() throws IOException {
        assertThat(this.<String>all("/Side_Reed_2", GIVES + ".shown[0].things[*].name")).containsExactly("Old Pike");
        assertThat(this.<Object>all("/Side_Reed_2", GIVES + ".shown[*].where")).isEmpty();
    }

    /** The people who leave are hidden, and the game says it all the same. What reaches nobody and what only moves an army stand nowhere. */
    @Test
    void whatTheGameDoesNotShowStandsByItself() throws IOException {
        assertThat(this.<String>all("/Story_Reed_2_Loud", GIVES + ".shown[*].sort"))
                .containsExactly("status", "status", "equipment", "amount", "population");
        assertThat(this.<String>all("/Story_Reed_2_Loud", GIVES + ".notShown[*].sort")).containsExactly("trait", "status");
        assertThat(this.<Boolean>all("/Story_Reed_2_Loud", GIVES + ".notShown[*].atStart")).containsExactly(true);
        assertThat(this.<Boolean>all("/Story_Reed_2_Loud", GIVES + ".notShown[*].forGood")).containsExactly(true, true);
        assertThat(this.<String>one("/Story_Reed_2_Loud", GIVES + ".shown[0].where")).isEqualTo("Old Pike");
    }

    /** The file calls the status one without an end, and the end of the task takes it away. */
    @Test
    void whatTheTaskTakesAwayAgainIsNotForGood() throws IOException {
        assertThat(this.<String>all("/Side_Reed_2", GIVES + ".notShown[*].sort")).containsExactly("status", "statusEnds");
        assertThat(this.<Boolean>all("/Side_Reed_2", GIVES + ".notShown[*].mixed")).containsExactly(true, true);
        assertThat(this.<Boolean>all("/Side_Reed_2", GIVES + ".notShown[*].atStart")).containsExactly(true);
        assertThat(this.<Boolean>all("/Side_Reed_2", GIVES + ".notShown[*].forGood")).isEmpty();
    }

    @Test
    void aRewardThatWaitsForWhatTheAnswerGivesSaysSo() throws IOException {
        assertThat(this.<Boolean>all("/Story_Reed_2_Loud", GIVES + ".shown[*].onlyIf.had")).containsExactly(true);
    }

    /** The Sweet Talk has no line for its Lamp Loan. */
    @Test
    void aTraitSaysWhatItOpensAndWhichWayToWinItStandsFor() throws IOException {
        assertThat(this.<String>all("/Side_Reed_1", GIVES + ".shown[0].opens[*].name")).containsExactly("Lamp Loan");
        assertThat(this.<String>all("/Side_Reed_1", GIVES + ".shown[0].text[*].text")).containsExactly("You lend a ", "lamp", ". You hope.");
        assertThat(this.<String>one("/Story_Lantern", GIVES + ".shown[0].counts.name")).isEqualTo("Outshine");
    }

    @Test
    void whatHasNoPageHasAName() throws IOException {
        assertThat(this.<String>all("/Story_Reed_3", "$.answers[*].gives.shown[*].names[*]"))
                .containsExactly("The Slipperer", "Judge Hoo", "Seat of the Oil");
        assertThat(this.<String>all("/Story_Reed_3", "$.answers[1].gives.shown[*].sort"))
                .containsExactly("councilSeat", "empireEffect", "priceChange", "notableJoins");
        assertThat(this.<Boolean>one("/Story_Reed_3", "$.answers[1].gives.shown[2].gain")).isTrue();
        assertThat(json("/Story_Reed_3")).contains("+1 Moon").doesNotContain("nobody sees");
    }

    /** The event answers by itself, and nobody sees it. */
    @Test
    void whatAnEventWithoutAWindowBringsBelongsToTheAnswer() throws IOException {
        assertThat(this.<Integer>one("/Quest_Marsh_1", GIVES + ".notShown[0].amount.value")).isEqualTo(7);
        assertThat(this.<Integer>one("/Quest_Marsh_1", GIVES + ".notShown[1].amount.value")).isEqualTo(50);
        assertThat(this.<Boolean>one("/Quest_Marsh_1", GIVES + ".notShown[1].amount.percent")).isTrue();
        assertThat(this.<String>one("/Quest_Marsh_1", GIVES + ".notShown[0].onlyIf.text"))
                .isEqualTo("somebody listens and your faction has the affinity of the Reed Folk");
    }

    /** "Only for the Reed Folk" would say too much where somebody has to listen as well. */
    @Test
    void aConditionNamesTheFactionsOnlyWhenItIsAboutNothingElse() throws IOException {
        assertThat(this.<Integer>all("/Quest_Marsh_1", GIVES + ".notShown[?(@.onlyIf.factions[0])].amount.value")).containsExactly(3);
        assertThat(this.<Boolean>all("/Quest_Marsh_1", GIVES + ".notShown[*].onlyIf.not")).containsExactly(true);
        assertThat(this.<String>one("/Quest_Marsh_1", GIVES + ".notShown[2].onlyIf.factions[0].name")).isEqualTo("Reed Folk");
    }

    /** An unfinished page is left out, and the numbers of the others still fit. Whether somebody was here, the game never looks. */
    @Test
    void aTalkSaysWhoSpeaksAndWhichPagesStandForEachOther() throws IOException {
        assertThat(this.<String>all("/Story_Reed_1", "$.talks[0].before[*].text[*].text"))
                .startsWith("It gets dark.", "Is this …, or am I early?");
        assertThat(this.<String>all("/Story_Reed_1", "$.talks[0].before[*].by.role")).containsExactly("narrator", "person", "narrator");
        assertThat(this.<String>all("/Story_Reed_1", "$.talks[0].after[*].by.name")).containsExactly("Old Rushes");
        assertThat(this.<String>all("/Story_Reed_1", "$.talks[0].after[0].onlyFor[*].name")).containsExactly("Reed Folk");
        assertThat(this.<String>all("/Story_Reed_1", "$.talks[0].after[1].notFor[*].name")).containsExactly("Reed Folk");
        assertThat(this.<Integer>all("/Story_Reed_1", "$.talks[0].after[*].insteadOf[*]")).containsExactly(1, 0);
    }

    /** That somebody "was marked earlier" tells a player nothing, but not everybody sees the page. */
    @Test
    void aPageThatWaitsForSomethingWithoutANameSaysOnlyThatItWaits() throws IOException {
        assertThat(this.<Object>all("/Story_Reed_1", "$.talks[0].before[*].onlyIf"))
                .containsExactly(Map.of("text", "if it rains and the Hero is Old Rushes and your city has a well"), Map.of());
    }

    @Test
    void aPageCanWaitForWhatSomebodyElsePlays() throws IOException {
        assertThat(this.<String>all("/Story_Reed_1", "$.talks[0].before[2].onlyWith[?(@.other)].faction.name")).containsExactly("Owl Court");
        assertThat(this.<Object>all("/Story_Reed_1", "$.talks[0].before[0].onlyWith[*]")).isEmpty();
    }
}
