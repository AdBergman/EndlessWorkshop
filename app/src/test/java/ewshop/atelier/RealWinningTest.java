package ewshop.atelier;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.core.Winning;
import ewshop.core.Winning.Condition;
import ewshop.core.Winning.Difficulty;
import ewshop.core.Winning.MapType;
import ewshop.core.Winning.OtherWay;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Stream;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIf;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Every way to win the real game is there and has its texts. On a developer's machine only: the file is private. */
@EnabledIf("theRealFileIsHere")
class RealWinningTest {
    private static final Path FILE = Path.of("../local-data/game-data.sqlite");
    private static final Set<String> NOT_PRINTED = Set.of("key", "kind", "icon");

    private static Winning winning;

    static boolean theRealFileIsHere() {
        return Files.exists(FILE);
    }

    @BeforeAll
    static void readTheGame() {
        winning = GameFile.read(FILE).winning();
    }

    @Test
    void nothingIsMissing() {
        assertThat(winning.paths()).hasSize(3).allMatch(path -> path.conditions().size() == 2 && path.gives().size() == 2);
        assertThat(winning.otherWays()).hasSize(2).filteredOn(OtherWay::atTheLastTurn).hasSize(1);
        assertThat(winning.deeds()).hasSize(12);
        assertThat(winning.difficulties()).hasSize(7);
        assertThat(winning.speeds()).hasSize(4);
        assertThat(winning.sharedVictory()).isPresent();
        assertThat(winning.turnsToHold()).isNotNull();
        assertThat(winning.reckoning()).isNotNull().satisfies(asking -> assertThat(asking.onYourPath()).isNotEmpty())
                .satisfies(asking -> assertThat(asking.onAnother()).isNotEmpty());
        assertThat(winning.maps()).filteredOn(map -> map.tidefalls() == null).as("drawn at the start").extracting(MapType::name)
                .containsExactly("Random");
    }

    @Test
    void whatAPathAsksForIsKnown() {
        List<Condition> conditions = winning.paths().stream().flatMap(path -> path.conditions().stream()).toList();

        assertThat(conditions).noneMatch(condition -> condition.text() == null);
        assertThat(conditions.stream().flatMap(condition -> condition.byMap().stream())).hasSize(2).noneMatch(byMap -> byMap.rule() == null);
        assertThat(conditions.stream().flatMap(condition -> condition.monument().stream())).hasSize(1)
                .noneMatch(monument -> monument.price() == null);
    }

    /** From the third difficulty on they get more, and from the fourth on they pay less. */
    @Test
    void theComputerPlayersGetAllOfTheirBonuses() {
        List<Difficulty> harder = winning.difficulties().subList(2, 7);

        assertThat(harder).extracting(Difficulty::cities)
                .allMatch(cities -> Stream.of(cities.industryAndDust(), cities.science(), cities.influence(), cities.food(), cities.approval())
                        .allMatch(Optional::isPresent));
        assertThat(harder).allMatch(one -> one.lessUpkeep().isPresent() && one.theirUnits().orElseThrow().experience().isPresent());
        assertThat(winning.difficulties()).extracting(one -> one.lessIndustry().orElse(0)).containsExactly(0, 0, 0, 10, 15, 20, 25);
        assertThat(winning.difficulties()).extracting(one -> one.lessInfluence().orElse(0)).containsExactly(0, 0, 0, 15, 20, 25, 30);
    }

    @Test
    void threeQuestsCanAddATraitForEachPath() {
        assertThat(winning.paths()).allSatisfy(path -> assertThat(path.fromQuests()).hasSize(3)
                .allMatch(trait -> trait.customFaction() && trait.factions() != null && trait.factions().size() == 2));
    }

    @Test
    void somePricesAreTheSameAtEverySpeed() {
        assertThat(winning.fixedPrices()).hasSize(14).filteredOn(price -> price.factions().isEmpty()).hasSize(6);
    }

    @Test
    void noTextShowsTheInsideOfTheGame() {
        assertThat(Stream.concat(winning.difficulties().stream().map(Difficulty::text), winning.otherWays().stream().map(OtherWay::text)))
                .noneMatch(Optional::isEmpty);

        assertThat(wordsIn(JsonMapper.shared().valueToTree(winning))).hasSizeGreaterThan(100)
                .noneMatch(words -> RealGameFileTest.RAW.matcher(words).find());
    }

    /** All that a page prints: everything but the names from the inside of the game, which a link and an icon need. */
    private static Stream<String> wordsIn(JsonNode answer) {
        if (answer.isString()) {
            return Stream.of(answer.asString());
        }
        return answer.isObject()
                ? answer.properties().stream().filter(part -> !NOT_PRINTED.contains(part.getKey())).flatMap(part -> wordsIn(part.getValue()))
                : answer.valueStream().flatMap(RealWinningTest::wordsIn);
    }
}
