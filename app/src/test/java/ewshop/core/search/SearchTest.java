package ewshop.core.search;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.core.EffectLine;
import ewshop.core.Kind;
import ewshop.core.Piece;
import ewshop.core.Ref;
import ewshop.core.Thing;
import ewshop.core.Things;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class SearchTest {
    private static final Ref LANTERNS = new Ref(Kind.MAJOR_FACTION, "Faction_Lantern", "Lantern Guild");
    private static final Ref REEDS = new Ref(Kind.MAJOR_FACTION, "Faction_Reed", "Reed Folk");

    private final List<Thing> things = new ArrayList<>();

    @Test
    void aNameComesBeforeATextAndTheStartOfANameBeforeItsMiddle() {
        add(Kind.TECHNOLOGY, "Glass Shade", "Keeps the wick dry.");
        add(Kind.UNIT, "Candlewick");
        add(Kind.UNIT, "Old Wick");
        add(Kind.UNIT, "Wickman");
        add(Kind.ABILITY, "Wick");

        assertThat(namesFor("wick")).containsExactly("Wick", "Wickman", "Old Wick", "Candlewick", "Glass Shade");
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
    void wordsInATextFindTheThingAndTheLineIsShown() {
        add(Kind.TRAIT, "Trimmed", "Smells of smoke.", "An upkeep in Copper is paid by every guild.");
        add(Kind.TRAIT, "Stingy", "Never wastes a match.", "-4 Copper Upkeep on every lit Unit");
        add(Kind.TRAIT, "Frugal", "-5 Copper Upkeep");
        add(Kind.TRAIT, "Rich", "+5 Copper");

        assertThat(found("copper upkeep")).containsExactly(
                "Frugal: -5 Copper Upkeep",
                "Stingy: -4 Copper Upkeep on every lit Unit",
                "Trimmed: An upkeep in Copper is paid by every guild.");
        assertThat(found("5 copper")).contains("Rich: +5 Copper", "Frugal: -5 Copper Upkeep");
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

        assertThat(new Search(Things.of(things)).find("moth")).extracting(hit -> hit.ref().kind() + hit.faction().map(of -> " of " + of.name()).orElse(""))
                .containsExactlyInAnyOrder("unit of Reed Folk", "unit of Lantern Guild", "resource", "quest");
    }

    @Test
    void aValueThatEverythingHasIsNotAHit() {
        IntStream.range(0, 100).forEach(number -> add(Kind.UNIT, "Lamp " + number, "+" + number + " Oil"));
        add(Kind.TRAIT, "Well filled", "+5 Oil on every Unit");

        assertThat(found("oil")).containsExactly("Well filled: +5 Oil on every Unit");
    }

    @Test
    void aLineIsReadTogetherWithTheHeadingOverIt() {
        things.add(new Thing(new Ref(Kind.ABILITY, "Glow", "Glow"), true, Optional.empty(), Optional.empty(), List.of(
                new EffectLine(text("When it burns:"), false), new EffectLine(text("Adds 3 Flames"), true), new EffectLine(text("+2 Copper"), false))));

        assertThat(found("burns flames")).containsExactly("Glow: When it burns: Adds 3 Flames");
        assertThat(found("copper")).containsExactly("Glow: +2 Copper");
    }

    @Test
    void whatIsNotListedIsNotFound() {
        things.add(new Thing(new Ref(Kind.UNIT, "Secret", "Secret"), false, Optional.empty(), Optional.of(text("Nobody knows.")), List.of()));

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

    private List<String> namesFor(String typed) {
        return new Search(Things.of(things)).find(typed).stream().map(hit -> hit.ref().name()).toList();
    }

    private List<String> found(String typed) {
        return new Search(Things.of(things)).find(typed).stream().map(hit -> hit.ref().name() + ": " + hit.line().orElse("")).toList();
    }

    private void add(Kind kind, String name, String... lines) {
        add(kind, name, Optional.empty(), lines);
    }

    private void add(Kind kind, String name, Ref faction, String... lines) {
        add(kind, name, Optional.of(faction), lines);
    }

    private void add(Kind kind, String name, Optional<Ref> faction, String... lines) {
        List<EffectLine> effects = List.of(lines).stream().map(line -> new EffectLine(text(line), false)).toList();
        things.add(new Thing(new Ref(kind, "Key_" + things.size(), name), true, faction, Optional.empty(), effects));
    }

    private static List<Piece> text(String words) {
        return List.of(new Piece(Optional.of(words), Optional.empty(), Optional.empty(), false, false));
    }
}
