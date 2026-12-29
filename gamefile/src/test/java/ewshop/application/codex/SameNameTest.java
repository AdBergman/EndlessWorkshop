package ewshop.application.codex;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.application.codex.Entry.Origin;
import ewshop.application.codex.Entry.Same;
import ewshop.domain.EffectLine;
import ewshop.domain.Ref;
import ewshop.domain.codex.Status;
import ewshop.gamefile.GameFile;
import ewshop.testing.TestGameFile;
import java.nio.file.Path;
import java.util.List;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;

/** Many things of the game have the same name. The entry of one says what is different about the others. */
class SameNameTest {
    private static final String FLASH = "UnitAbility/Ability_Flash.json";
    private static final String MIRROR = "UnitAbility/Ability_Mirror.json";
    private static final String LOST = "UnitAbility/Ability_Lost.json";

    private final Path file = TestGameFile.create();

    @Test
    void anotherOneSaysTheFirstLineThatIsNotHereToo() {
        says(FLASH, "When attacking:", "Everybody blinks.");
        says(MIRROR, "When attacking:", "Nobody blinks.");
        name(MIRROR, "Sudden Flash");

        assertThat(others("Ability_Flash")).singleElement().satisfies(mirror -> {
            assertThat(words(mirror)).containsExactly("Nobody blinks.");
            assertThat(mirror.says().orElseThrow()).noneMatch(EffectLine::under);
            assertThat(mirror.whoHas()).isEmpty();
        });
    }

    @Test
    void aHeadingComesWithWhatStandsUnderIt() {
        says(FLASH, "When attacking:", "Everybody blinks.");
        says(MIRROR, "When defending:", "Everybody blinks.", "And again.");
        name(MIRROR, "Sudden Flash");

        assertThat(others("Ability_Flash")).singleElement().satisfies(mirror ->
                assertThat(words(mirror)).containsExactly("When defending:", "Everybody blinks."));
    }

    @Test
    void ofTwoWithTheSameWordsItCountsWhoHasThem() {
        for (String ability : List.of(FLASH, MIRROR, LOST)) {
            says(ability, "Everybody blinks.");
            name(ability, "Sudden Flash");
        }
        TestGameFile.change(file, "DELETE FROM texts WHERE text_key LIKE '%Ability_Mirror.json description'");

        List<Same> others = others("Ability_Flash");

        assertThat(others).allSatisfy(other -> assertThat(other.saysNothingElse()).isTrue()).extracting(other -> other.ref().key())
                .containsExactly("Ability_Lost", "Ability_Mirror");
        assertThat(others.getFirst().origin()).contains(Origin.NOT_KNOWN);
        assertThat(others.getLast().whoHas().orElseThrow()).extracting(Ref::name).containsExactly("Drifter");
    }

    @Test
    void ofALongTextOnlyTheParagraphsThatAreNotHereStandThere() {
        name("StatusDefinition/Status_Forgotten.json", "Dim the Lamps");
        text("ActionTypeUIMappers/Action_Dim.json", "Everybody sits down.\nThe lamps go out. Good night.");
        text("StatusDefinition/Status_Forgotten.json", "Good night. Everybody sits down.\nThe lamps go on. Good night.");

        assertThat(others("Action_Dim")).singleElement().satisfies(status ->
                assertThat(words(status)).containsExactly("The lamps go on. Good night."));
    }

    @Test
    void ofTwoOthersThatSayTheSameOneIsEnough() {
        says(FLASH, "Everybody blinks.");
        for (String ability : List.of(MIRROR, LOST)) {
            says(ability, "Nobody blinks.");
            name(ability, "Sudden Flash");
        }

        assertThat(others("Ability_Flash")).singleElement().satisfies(other -> assertThat(words(other)).containsExactly("Nobody blinks."));
    }

    @Test
    void aStatusSaysWhatItIsOn() {
        name("StatusDefinition/Status_Night_Shift.json", "Shaded");

        assertThat(others("Status_Night_Shift")).singleElement().satisfies(shaded -> {
            assertThat(shaded.on()).contains(Status.On.UNIT);
            assertThat(shaded.inBattle()).isTrue();
            assertThat(shaded.saysNothingElse()).as("the game has no words about it").isFalse();
        });
    }

    private void name(String path, String name) {
        TestGameFile.change(file, "UPDATE texts SET text = ? WHERE text_key = '%' || ? || ' title'", name, path);
    }

    private void text(String path, String text) {
        TestGameFile.change(file, "UPDATE texts SET text = ? WHERE text_key = '%' || ? || ' description'", text, path);
    }

    private void says(String path, String... lines) {
        String all = List.of(lines).stream()
                .map(line -> "{\"kind\": \"mapperLine\", \"key\": \"%%1\", \"state\": \"rendered\", \"text\": \"%s\"}".formatted(line))
                .collect(Collectors.joining(", ", "[", "]"));
        TestGameFile.change(file, "INSERT OR REPLACE INTO derived_fields (path, field, value) VALUES (?, 'tooltipLines', ?)", path, all);
    }

    private List<Same> others(String key) {
        return Codex.of(GameFile.read(file)).find(key).flatMap(Entry::sameName).orElseThrow();
    }

    private static List<String> words(Same other) {
        return other.says().orElseThrow().stream().map(line -> line.text().stream().flatMap(piece -> piece.text().stream()).collect(Collectors.joining()))
                .toList();
    }
}
