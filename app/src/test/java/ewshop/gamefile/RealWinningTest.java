package ewshop.gamefile;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.Winning;
import ewshop.domain.Winning.Condition;
import ewshop.domain.Winning.Difficulty;
import ewshop.domain.Winning.MapType;
import ewshop.domain.Winning.OtherWay;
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
        System.out.println("difficulties: less Industry and Influence in percent " + winning.difficulties().stream()
                .map(one -> one.lessIndustry().orElse(0) + " and " + one.lessInfluence().orElse(0)).toList());
        assertThat(winning.difficulties()).anyMatch(one -> one.lessIndustry().isPresent()).anyMatch(one -> one.lessInfluence().isPresent());
    }

    @Test
    void aQuestCanAddATraitForEachPath() {
        System.out.println("winning: traits that a quest adds for each path "
                + winning.paths().stream().map(path -> path.ref().name() + " " + path.fromQuests().size()).toList());
        assertThat(winning.paths()).allSatisfy(path -> assertThat(path.fromQuests()).isNotEmpty()
                .allMatch(trait -> trait.customFaction() && trait.factions() != null && !trait.factions().isEmpty()));
    }

    @Test
    void somePricesAreTheSameAtEverySpeed() {
        System.out.printf("speeds: %d prices are the same, %d of them for everybody%n", winning.fixedPrices().size(),
                winning.fixedPrices().stream().filter(price -> price.factions().isEmpty()).count());
        assertThat(winning.fixedPrices()).isNotEmpty().anyMatch(price -> price.factions().isEmpty());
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
