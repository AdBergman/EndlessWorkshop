package ewshop.application.search;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.Building;
import ewshop.domain.Cities;
import ewshop.domain.District;
import ewshop.domain.District.Level;
import ewshop.domain.EffectLine;
import ewshop.domain.Gift;
import ewshop.domain.Kind;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import ewshop.domain.Technology;
import ewshop.domain.Thing;
import ewshop.domain.Things;
import ewshop.domain.Unit;
import ewshop.domain.Unlock;
import ewshop.domain.codex.AsTheGameHasIt;
import ewshop.domain.codex.Facts;
import ewshop.domain.codex.Status;
import ewshop.domain.quest.Answer;
import ewshop.domain.quest.Place;
import ewshop.domain.quest.Quest;
import ewshop.domain.quest.Quests;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.EnumSource;
import org.junit.jupiter.params.provider.ValueSource;

class SearchTest {
    private static final Ref LANTERNS = new Ref(Kind.MAJOR_FACTION, "Faction_Lantern", "Lantern Guild");
    private static final Ref REEDS = new Ref(Kind.MAJOR_FACTION, "Faction_Reed", "Reed Folk");

    private final List<Thing> things = new ArrayList<>();
    private final List<Unit> units = new ArrayList<>();
    private final List<Technology> technologies = new ArrayList<>();
    private final List<District> districts = new ArrayList<>();
    private final List<Building> improvements = new ArrayList<>();
    private final List<Quest> quests = new ArrayList<>();
    private final Map<Ref, Status> statuses = new HashMap<>();
    private final Map<Ref, List<Ref>> broughtBy = new HashMap<>();
    private final Map<Ref, Integer> points = new HashMap<>();
    private final Map<Ref, Ref> sameAction = new HashMap<>();
    private final Map<Ref, List<Ref>> powers = new HashMap<>();
    private final Map<Ref, AsTheGameHasIt> inTheGame = new HashMap<>();

    @Test
    void aNameComesBeforeATextAndTheStartOfANameBeforeItsMiddle() {
        add(Kind.TECHNOLOGY, "Glass Shade", "Keeps the wick dry.");
        add(Kind.UNIT, "Candlewick");
        add(Kind.UNIT, "Old Wick");
        add(Kind.UNIT, "Wickman");
        add(Kind.ABILITY, "Wick");

        assertThat(namesFor("wick")).containsExactly("Wick", "Wickman", "Old Wick", "Candlewick", "Glass Shade");
    }

    /** Whoever has read the old name in the game looks for that one. */
    @Test
    void theNameThatTheGameAlsoHasForAThingFindsIt() {
        add(Kind.FACTION_ACTION, "Long Nap", "Everybody sleeps.");
        inTheGame.put(things.getFirst().ref(), new AsTheGameHasIt(Optional.of("Forced Rest"), Optional.empty()));

        assertThat(found("forced rest")).containsExactly("Long Nap: The game also calls it: Forced Rest.");
        assertThat(found("long nap")).containsExactly("Long Nap: Everybody sleeps.");
    }

    @ParameterizedTest
    @ValueSource(strings = {"lighthouse", "LIGHTHOUSES", "líghthouse", "lighth", "lighthuose", "lihgthouse", "lighttouse", "ligthhose", "keeper of hte lighthuse",
            "keeperof the lighthouse", "light house"})
    void bigLettersAccentsPluralsSpacesAndSlipsDoNotMatter(String typed) {
        add(Kind.UNIT, "Keeper of the Lighthouse");
        add(Kind.UNIT, "Heron");

        assertThat(namesFor(typed)).containsExactly("Keeper of the Lighthouse");
    }

    @Test
    void aSlipIsOnlyForgivenWhenNothingIsWrittenLikeThat() {
        add(Kind.UNIT, "Moth");
        add(Kind.UNIT, "Mouth");

        assertThat(namesFor("moth")).containsExactly("Moth");
        assertThat(namesFor("mouht")).containsExactly("Mouth");
        assertThat(namesFor("om")).isEmpty();
    }

    @Test
    void aFewLettersAreOnlyFoundWithinAWord() {
        add(Kind.DISTRICT, "Ash Pit");
        add(Kind.DISTRICT, "Sharpener");

        assertThat(namesFor("arp")).containsExactly("Sharpener");
        assertThat(namesFor("hp")).isEmpty();
        assertThat(namesFor("h p")).isEmpty();
        assertThat(namesFor("ashpit")).containsExactly("Ash Pit");
    }

    /** "The Road" has the letters of "hero", but nobody who types that is looking for it. */
    @Test
    void whatGoesOverASpaceBeginsWithAWord() {
        add(Kind.QUEST, "The Fork in the Road");

        assertThat(namesFor("hero")).isEmpty();
        assertThat(namesFor("theroad")).containsExactly("The Fork in the Road");
        assertThat(namesFor("oad")).containsExactly("The Fork in the Road");
    }

    @ParameterizedTest
    @ValueSource(strings = {"how do i get copper", "how to get copper", "what gives copper", "copper where", "what is copper", "how do i get coper", "more copper for herons",
            "copper vs herons", "copper versus herons", "copper against herons"})
    void smallWordsAreLeftOutWhenNothingHasThem(String typed) {
        add(Kind.TRAIT, "Frugal", "+5 Copper from Herons");

        assertThat(namesFor(typed)).containsExactly("Frugal");
    }

    @Test
    void smallWordsCountWhereSomethingHasThem() {
        add(Kind.QUEST, "How to Get More");
        add(Kind.QUEST, "The Moth");
        add(Kind.UNIT, "Moth");

        assertThat(namesFor("how to get more")).containsExactly("How to Get More");
        assertThat(namesFor("the moth")).containsExactly("The Moth");
        assertThat(namesFor("teh moth")).containsExactly("The Moth");
        assertThat(namesFor("what is the")).isEmpty();
    }

    /** "Moth" of the game's words says nothing, and the one of the actions does. */
    @Test
    void whatSaysNothingNeverStandsBeforeAnotherOfTheSameName() {
        add(Kind.TERM, "Moth");
        add(Kind.ACTION, "Moth", "Flies into the light.");
        add(Kind.UNIT, "Moth Hunter");

        assertThat(found("moth")).containsExactly("Moth: Flies into the light.", "Moth: ", "Moth Hunter: ");
    }

    @Test
    void aTraitForAFactionOfYourOwnStandsBesideTheOneOfAFaction() {
        add(Kind.TRAIT, "Night Shift", "+2 Songs");
        add(Kind.TRAIT, "Night Shift", "+2 Songs");
        points.put(things.getFirst().ref(), 15);

        assertThat(hits("night shift")).extracting(Search.Hit::points).containsExactlyInAnyOrder(Optional.of(15), Optional.empty());
    }

    /** The file has an entry for the army that does it, and one for the button. */
    @Test
    void oneActionOfThePlayerStandsOnce() {
        add(Kind.ACTION, "Light a Lamp");
        add(Kind.CONSTRUCTION_ACTION, "Light a Lamp", "It costs a match.");
        add(Kind.ACTION, "Light a Lamp", "For somebody else.");
        things.stream().limit(2).forEach(thing -> sameAction.put(thing.ref(), things.getFirst().ref()));

        assertThat(found("light a lamp")).containsExactly("Light a Lamp: For somebody else.", "Light a Lamp: It costs a match.");
    }

    /** The game has a record for each of them, and the list one row. */
    @Test
    void aPowerOfSeveralFactionsNamesThemAll() {
        add(Kind.FACTION_ACTION, "Hum", "Hums.");
        add(Kind.FACTION_ACTION, "Hum", "Hums.");
        things.forEach(thing -> sameAction.put(thing.ref(), things.getFirst().ref()));
        var owls = new Ref(Kind.MAJOR_FACTION, "Faction_Owl", "Owls");
        things.forEach(thing -> powers.put(thing.ref(), List.of(owls, REEDS)));

        assertThat(hits("hum")).singleElement().satisfies(hit -> assertThat(hit.onlyFor()).contains(List.of(owls, REEDS)));
    }

    @Test
    void theNumbersSayHowManyThereAreAlsoOfTheKindsThatWereNotAskedFor() {
        IntStream.range(0, 25).forEach(number -> add(Kind.UNIT, "Moth " + (char) ('a' + number)));
        add(Kind.TERM, "Moth");

        Search.Found units = search().find("moth", Set.of("unit"), 20, 20);

        assertThat(units.all()).isEqualTo(25);
        assertThat(units.hits()).extracting(hit -> hit.ref().name()).containsExactly("Moth u", "Moth v", "Moth w", "Moth x", "Moth y");
        assertThat(units.kinds()).containsExactly(new Search.Count("unit", 25), new Search.Count("term", 1));
    }

    @Test
    void withoutAQuestionAKindIsAListByName() {
        add(Kind.TERM, "Wick");
        add(Kind.TERM, "ash");
        add(Kind.TERM, "Moth");
        add(Kind.UNIT, "Heron");

        assertThat(search().find(" ", Set.of("term"), 0, 20).hits()).extracting(hit -> hit.ref().name()).containsExactly("ash", "Moth", "Wick");
        assertThat(search().find("", Set.of(), 0, 20)).isEqualTo(new Search.Found(0, List.of(), List.of()));
    }

    /** Two lists in two languages, because only the browser knows addresses. */
    @ParameterizedTest
    @EnumSource(Kind.class)
    void theFrontendKnowsEveryKind(Kind kind) throws IOException {
        assertThat(Files.readString(Path.of("..", "frontend", "src", "game", "types.ts"))).contains("| \"" + kind + "\"");
    }

    /** A higher level has no page of its own. */
    @Test
    void aHigherLevelLeadsToItsDistrictAndStandsThereOnce() {
        add(Kind.DISTRICT, "Lantern Works");
        Ref works = things.getFirst().ref();
        districts.add(new District(Building.builder().ref(works).onlyFor(List.of()).sources(List.of()).build(), Optional.empty(), List.of(), List.of(), List.of(), List.of(
                new Level(2, "Grand Lantern Works", List.of(), List.of()), new Level(3, null, List.of(), List.of())), Optional.empty(), List.of()));

        assertThat(hits("grand lantern")).extracting(Search.Hit::ref)
                .containsExactly(new Ref(Kind.DISTRICT, works.key(), "Grand Lantern Works"));
        assertThat(found("grand lantern works")).containsExactly("Grand Lantern Works: Level 2 of Lantern Works");
        assertThat(namesFor("lantern works")).containsExactly("Lantern Works");
        assertThat(search().find("", Set.of("district"), 0, 20).hits()).extracting(hit -> hit.ref().name()).containsExactly("Lantern Works");
    }

    @Test
    void aUnitIsFoundByItsClass() {
        add(Kind.UNIT, "Spark", LANTERNS);
        add(Kind.UNIT, "Heron", REEDS);
        Ref spark = things.getFirst().ref();
        units.add(Unit.builder().ref(spark).unitClass(new Ref(Kind.UNIT_CLASS, "Class_Torch", "Torchbearer")).era(Optional.empty()).abilities(List.of())
                .sources(List.of()).build());

        assertThat(namesFor("lantern torchbearers")).containsExactly("Spark");
        assertThat(namesFor("reed torchbearers")).isEmpty();
    }

    @Test
    void wordsInATextFindTheThingAndTheLineIsShown() {
        add(Kind.TRAIT, "Trimmed", "Smells of smoke.", "An upkeep in Copper is paid by every guild.");
        add(Kind.TRAIT, "Stingy", "Never wastes a match.", "-4 Copper Upkeep on every lit Unit");
        add(Kind.TRAIT, "Frugal", "-5 Copper Upkeep");
        add(Kind.TRAIT, "Rich", "+5 Copper");

        assertThat(found("copper upkeep")).containsExactly(
                "Frugal: \u22125 Copper Upkeep",
                "Stingy: \u22124 Copper Upkeep on every lit Unit",
                "Trimmed: An upkeep in Copper is paid by every guild.");
        assertThat(found("5 copper")).contains("Rich: +5 Copper", "Frugal: \u22125 Copper Upkeep");
    }

    @Test
    void aWordMayAlsoBeTheKindOrTheFaction() {
        add(Kind.UNIT, "Spark", LANTERNS, "Burns oil.");
        add(Kind.UNIT, "Heron", REEDS, "Hates oil.");
        add(Kind.TECHNOLOGY, "Ground Lens", LANTERNS, "Saves oil.");

        assertThat(namesFor("lantern units")).containsExactly("Spark");
        assertThat(namesFor("oil reed")).containsExactly("Heron");
        assertThat(namesFor("lantern")).containsExactly("Spark", "Ground Lens");
    }

    @Test
    void thingsWithTheSameNameAreToldApartAndThoseThatLookTheSameStandThereOnce() {
        add(Kind.UNIT, "Moth", REEDS, "Drawn to the light.");
        add(Kind.RESOURCE, "Moth", "Drawn to the light.");
        add(Kind.UNIT, "Moth", LANTERNS, "Drawn to the light.");
        add(Kind.QUEST, "Moth", "The first step.");
        add(Kind.QUEST, "Moth", "The first step.");

        assertThat(hits("moth")).extracting(hit -> hit.ref().kind() + hit.faction().map(of -> " of " + of.name()).orElse(""))
                .containsExactlyInAnyOrder("unit of Reed Folk", "unit of Lantern Guild", "resource", "quest");
    }

    @Test
    void aValueThatEverythingHasIsNotAHit() {
        IntStream.range(0, 100).forEach(number -> add(Kind.UNIT, "Lamp " + number, "+" + number + " Oil"));
        add(Kind.TRAIT, "Well filled", "+5 Oil on every Unit");

        assertThat(found("oil")).containsExactly("Well filled: +5 Oil on every Unit");
    }

    /** A companion says it a second time, so that makes the value no more common. */
    @Test
    void whatACompanionGivesDoesNotCountAgain() {
        IntStream.range(0, 99).forEach(number -> add(Kind.TRAIT, "Lamp " + number, "+" + number + " Oil"));
        IntStream.range(0, 99).forEach(number -> add(Kind.PARTNER_EFFECT, "Lamp " + number, "+" + number + " Oil", "+1 Song on Haven"));

        assertThat(hits("Lamp 7")).filteredOn(hit -> hit.ref().name().equals("Lamp 7")).hasSize(2)
                .allSatisfy(hit -> assertThat(hit.line()).contains("+7 Oil"));
    }

    /** Its lines only tell a tale. A line of it that has the words still stands there. */
    @Test
    void aUnitIsShownWithWhatItIsAndCanDo() {
        add(Kind.UNIT, "Heron", "It waits in the shallow water.");
        var infantry = new Ref(Kind.UNIT_CLASS, "Class_Infantry", "Heavy Infantry");
        List<Ref> abilities = Stream.of("Infantry", "Long Beak II", "Patience").map(name -> new Ref(Kind.ABILITY, "Ability_" + name, name)).toList();
        units.add(Unit.builder().ref(things.getFirst().ref()).unitClass(infantry).era(Optional.of(3)).abilities(abilities)
                .sources(List.of()).build());

        assertThat(found("heron")).containsExactly("Heron: Heavy Infantry; Era 3; Long Beak II, Patience");
        assertThat(found("shallow")).containsExactly("Heron: It waits in the shallow water.");
    }

    /** Its tale is only shown where nothing else is there. */
    @Test
    void aTechnologyIsShownWithWhatItUnlocks() {
        add(Kind.TECHNOLOGY, "Dry Feet", "The marsh has patience.");
        add(Kind.TECHNOLOGY, "Dry Hands", "Nobody knows why.");
        var bridge = new Unlock(Unlock.Opens.BUILD, Optional.of(new Ref(Kind.IMPROVEMENT, "Bridge", "Plank Bridge")), Optional.empty(), Optional.empty());
        technologies.add(technology(0).unlocks(List.of(bridge)).gives(List.of(Gift.ofDust("40", Optional.empty()))).effects(List.of(line("+2 Copper", false))).build());
        technologies.add(technology(1).build());

        assertThat(found("dry")).containsExactly("Dry Feet: Unlocks Plank Bridge; Gives 40 Dust; +2 Copper", "Dry Hands: Nobody knows why.");
    }

    private Technology.TechnologyBuilder technology(int thing) {
        return Technology.builder().ref(things.get(thing).ref()).onlyFor(List.of()).unlocks(List.of()).gives(List.of()).effects(List.of());
    }

    /** Whoever plays a faction then sees the list of that faction, but only when the hit stands in it. */
    @Test
    void aHitSaysWhichFactionsCanHaveItUnlessAllCan() {
        add(Kind.TECHNOLOGY, "Lamp Law");
        add(Kind.TECHNOLOGY, "Lamp Lore");
        add(Kind.IMPROVEMENT, "Lamp Shop");
        technologies.add(technology(0).onlyFor(List.of(LANTERNS, REEDS)).build());
        technologies.add(technology(1).build());
        improvements.add(Building.builder().ref(things.get(2).ref()).onlyFor(List.of(REEDS)).sources(List.of()).build());

        assertThat(hits("lamp")).extracting(Search.Hit::onlyFor)
                .containsExactly(Optional.of(List.of(LANTERNS, REEDS)), Optional.empty(), Optional.of(List.of(REEDS)));
    }

    @Test
    void aStatusSaysWhatBringsIt() {
        add(Kind.STATUS, "Damp");
        add(Kind.STATUS, "Dampened");
        Ref damp = things.getFirst().ref();
        things.forEach(thing -> statuses.put(thing.ref(), new Status(Status.On.UNIT, false, true, Optional.empty(), false, Optional.empty(), false, false,
                Optional.empty(), Optional.empty())));
        broughtBy.put(damp, List.of(new Ref(Kind.QUEST, "Rain", "Rain"), new Ref(Kind.NARRATIVE_EVENT, "Mist", "Mist"),
                new Ref(Kind.NARRATIVE_EVENT, "Fog", "Fog")));

        assertThat(hits("damp")).extracting(Search.Hit::from).containsExactly(
                Optional.of(List.of(new Search.From(Kind.NARRATIVE_EVENT, 2, Optional.empty()), new Search.From(Kind.QUEST, 1, Optional.of("Rain")))),
                Optional.empty());
    }

    @ParameterizedTest
    @CsvSource({"retaliate, Retaliation", "retaliates, Retaliation", "declare, Declaration", "corrupt, Corruption"})
    void aVerbFindsTheWordOfTheGameThatIsItsNoun(String verb, String noun) {
        add(Kind.ABILITY, verb);
        add(Kind.TERM, noun);
        add(Kind.UNIT, noun);

        assertThat(namesFor(verb)).startsWith(noun);
    }

    @Test
    void aLineIsReadTogetherWithTheHeadingOverIt() {
        things.add(new Thing(new Ref(Kind.ABILITY, "Glow", "Glow"), true, Optional.empty(), Optional.empty(), Optional.empty(), Optional.empty(), List.of(
                line("When it burns:", false), line("Adds 3 Flames", true), line("+2 Copper", false)), List.of()));

        assertThat(found("burns flames")).containsExactly("Glow: When it burns: Adds 3 Flames");
        assertThat(found("copper")).containsExactly("Glow: +2 Copper");
    }

    @Test
    void aHeadingAndItsLineAreOneTextAlsoWhenTheGamePrintsThemAsEqualLines() {
        things.add(new Thing(new Ref(Kind.TRAIT, "Trait_Glow", "Glow"), true, Optional.empty(), Optional.empty(), Optional.empty(), Optional.empty(), List.of(
                line("When it burns:", false), line("+3 Flames", false), line("+2 Copper", false)), List.of()));

        assertThat(found("glow")).containsExactly("Glow: When it burns: +3 Flames");
        assertThat(found("copper")).containsExactly("Glow: When it burns: +2 Copper");
    }

    @Test
    void aHeadingAloneIsNoLine() {
        List<EffectLine> effects = List.of(line("When it burns: ", false));
        things.add(new Thing(new Ref(Kind.STATUS, "Glow", "Glow"), true, Optional.empty(), Optional.empty(),
                Optional.of(text("While it lasts:\nIt is warm.")), Optional.empty(), effects, List.of()));
        things.add(new Thing(new Ref(Kind.STATUS, "Glimmer", "Glimmer"), true, Optional.empty(), Optional.empty(), Optional.empty(),
                Optional.empty(), effects, List.of()));

        assertThat(found("gl")).containsExactly("Glow: It is warm.", "Glimmer: ");
    }

    @Test
    void whatIsNotListedIsNotFound() {
        things.add(new Thing(new Ref(Kind.UNIT, "Secret", "Secret"), false, Optional.empty(), Optional.empty(), Optional.of(text("Nobody knows.")),
                Optional.empty(), List.of(), List.of()));

        assertThat(namesFor("secret")).isEmpty();
        assertThat(namesFor("knows")).isEmpty();
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "  ", "a", "?!", "'", "%", "\\", "[(*", "<b>", "🕯", "nothing like it", "\0\n"})
    void anOddQuestionHasNoAnswer(String typed) {
        add(Kind.UNIT, "Spark", "A small light.");

        assertThat(namesFor(typed)).isEmpty();
    }

    @Test
    void aVeryLongQuestionIsAnsweredAsWell() {
        add(Kind.UNIT, "Spark", "A small light.");

        assertThat(namesFor("spark ".repeat(2000))).containsExactly("Spark");
        assertThat(namesFor("x".repeat(8000))).isEmpty();
    }

    @Test
    void thereAreAtMostTwentyHits() {
        IntStream.range(0, 30).forEach(number -> add(Kind.UNIT, "Lamp " + number));

        assertThat(namesFor("lamp")).hasSize(20);
    }

    @Test
    void theLevelsOfANameStandInTheirOrder() {
        Stream.of("Slowed V", "Slowed IV", "Slowed II", "Slowed I", "Slowed III").forEach(name -> add(Kind.STATUS, name));

        assertThat(namesFor("slowed")).containsExactly("Slowed I", "Slowed II", "Slowed III", "Slowed IV", "Slowed V");
    }

    /** "Slow Dance" has the letters too, but no name says "slowd" as it was typed. A word that a text has is no slip. */
    @Test
    void aSlipFindsANameBeforeWhatOnlyHasTheLetters() {
        add(Kind.NARRATIVE_EVENT, "Slow Dance");
        add(Kind.STATUS, "Slowed", "It cannot dance.", "Follow slowdown rules.");
        add(Kind.TRAIT, "Lamp", "Stops the incoming rain.");
        add(Kind.TRAIT, "Incomin");

        assertThat(namesFor("slowd")).containsExactly("Slowed", "Slow Dance");
        assertThat(namesFor("incoming")).containsExactly("Lamp");
    }

    @ParameterizedTest
    @CsvSource({"how do I get rid of my moths,Moths", "who can build a lamp post,Lamp Post", "who can't get my moths,Moths"})
    void aQuestionFindsWhatItIsAbout(String question, String name) {
        add(Kind.STATUS, "Moths");
        add(Kind.STATUS, "Lamp Post");

        assertThat(namesFor(question)).containsExactly(name);
    }

    @Test
    void aMinusIsPrintedAsEverywhereElse() {
        add(Kind.STATUS, "Damp", "-15 Songs in well-lit rooms");

        assertThat(found("songs")).containsExactly("Damp: \u221215 Songs in well-lit rooms");
    }

    /** The first sentence of a word often only says that it exists. */
    @Test
    void aWordOfTheGameSaysMoreThanItsFirstSentence() {
        add(Kind.TERM, "Moth", "A Moth is an animal.", "It eats one coat per turn.", "x".repeat(400));
        add(Kind.STATUS, "Lamp", "It burns.", "It smells.");

        assertThat(found("moth")).containsExactly("Moth: A Moth is an animal. It eats one coat per turn.");
        assertThat(found("lamp")).containsExactly("Lamp: It burns.");
    }

    @Test
    void aNumberIsTheSameWithAndWithoutAComma() {
        add(Kind.TRAIT, "Well filled", "Opens at 1,800 Oil");

        assertThat(namesFor("1800 oil")).containsExactly("Well filled");
        assertThat(namesFor("1,800 oil")).containsExactly("Well filled");
    }

    @Test
    void eachStepOfAStoryIsAHitWithTheWordsOnItsButtons() {
        add(Kind.QUEST, "Moth", "The same chapter.");
        add(Kind.QUEST, "Moth", "The same chapter.");
        quest(0, 1, "Catch it", "Let it fly");
        quest(1, 2);

        assertThat(hits("moth")).extracting(hit -> hit.place().orElseThrow().step() + " " + hit.line().orElse(""))
                .containsExactly("1 Catch it / Let it fly", "2 The same chapter.");
        assertThat(found("let it")).containsExactly("Moth: Catch it / Let it fly");
        assertThat(hits("reed quest")).hasSize(2);
    }

    /** Who makes mods knows the keys. A name still comes first, and a word of a player only looks in them when nothing else has it. */
    @Test
    void aKeyOrAPartOfItIsFoundAfterTheNames() {
        things.add(withKey("Unit_ReedFolk_Heron", "Old Moth"));
        things.add(withKey("Unit_ReedFolk_Heron_Tall", "Old Moth"));
        things.add(withKey("Unit_Lantern", "ReedFolk Friend"));
        things.add(withKey("Moth_7", "Lantern Moth"));

        assertThat(hits("ReedFolk")).extracting(hit -> hit.ref().key() + " " + hit.byKey())
                .containsExactly("Unit_Lantern false", "Unit_ReedFolk_Heron true", "Unit_ReedFolk_Heron_Tall true");
        assertThat(hits("reedfolk")).extracting(hit -> hit.ref().key()).containsExactly("Unit_Lantern");
        assertThat(hits("Unit_ReedFolk_Heron")).first().extracting(hit -> hit.ref().key()).isEqualTo("Unit_ReedFolk_Heron");
        assertThat(hits("Unit_Lantern")).extracting(hit -> hit.ref().key()).startsWith("Unit_Lantern", "Moth_7");
        assertThat(hits("folk heron tall")).extracting(hit -> hit.ref().key()).containsExactly("Unit_ReedFolk_Heron_Tall");
        assertThat(hits("it")).isEmpty();
        assertThat(hits("Moth_7" + "_".repeat(100) + "Lantern")).as("read as far as any question").extracting(hit -> hit.ref().key())
                .containsExactly("Moth_7");
    }

    private static Thing withKey(String key, String name) {
        return new Thing(new Ref(Kind.UNIT, key, name), true, Optional.empty(), Optional.empty(), Optional.empty(), Optional.empty(), List.of(), List.of());
    }

    /** @param thing its place in the list of things */
    private void quest(int thing, int step, String... buttons) {
        quests.add(Quest.builder().ref(things.get(thing).ref()).place(Optional.of(new Place(REEDS, 1, step, List.of(), false)))
                .answers(Stream.of(buttons).map(word -> new Answer(Optional.of(word), List.of(), false, Optional.empty())).toList()).build());
    }

    private Search search() {
        var cities = new Cities(districts, List.of(), List.of(), List.of(), improvements, List.of(), null);
        return new Search(Things.of(things), units, technologies, cities, new Quests(quests, List.of(), List.of()),
                new Facts(statuses, List.of(), Set.of(), Set.of(), Map.of(), Map.of(), points, Map.of(), Map.of(), Map.of(), Set.of(), sameAction,
                        Map.of(), List.of(), Map.of(), Set.of(), inTheGame),
                status -> broughtBy.getOrDefault(status, List.of()), powers);
    }

    private List<Search.Hit> hits(String typed) {
        return search().find(typed, Set.of(), 0, 20).hits();
    }

    private List<String> namesFor(String typed) {
        return hits(typed).stream().map(hit -> hit.ref().name()).toList();
    }

    private List<String> found(String typed) {
        return hits(typed).stream().map(hit -> hit.ref().name() + ": " + hit.line().orElse("")).toList();
    }

    private void add(Kind kind, String name, String... lines) {
        add(kind, name, Optional.empty(), lines);
    }

    private void add(Kind kind, String name, Ref faction, String... lines) {
        add(kind, name, Optional.of(faction), lines);
    }

    private void add(Kind kind, String name, Optional<Ref> faction, String... lines) {
        List<EffectLine> effects = List.of(lines).stream().map(line -> line(line, false)).toList();
        things.add(new Thing(new Ref(kind, "Key_" + things.size(), name), true, Optional.empty(), faction, Optional.empty(), Optional.empty(), effects,
                List.of()));
    }

    private static List<Piece> text(String words) {
        return List.of(new Piece(Optional.of(words), Optional.empty(), Optional.empty(), false, false));
    }

    private static EffectLine line(String words, boolean under) {
        return new EffectLine(text(words), under, Optional.empty());
    }
}
