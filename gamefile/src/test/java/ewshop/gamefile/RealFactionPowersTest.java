package ewshop.gamefile;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toCollection;
import static org.assertj.core.api.Assertions.assertThat;

import ewshop.application.codex.Codex;
import ewshop.application.search.Search;
import ewshop.domain.FactionPowers;
import ewshop.domain.GameData;
import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.domain.faction.FactionAction;
import ewshop.domain.faction.MajorFaction;
import ewshop.domain.faction.MajorFaction.Power;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;
import java.util.stream.Stream;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIf;

/** On a developer's machine only: the file is private. */
@EnabledIf("theRealFileIsHere")
class RealFactionPowersTest {
    private static final Path FILE = Path.of("../local-data/game-data.sqlite");

    private static GameData game;
    private static List<Ref> list;
    private static Map<Ref, List<Ref>> powers;

    static boolean theRealFileIsHere() {
        return Files.exists(FILE);
    }

    @BeforeAll
    static void readTheGame() {
        game = GameFile.read(FILE);
        list = Search.of(game, Codex.of(game)).find("", Set.of(Kind.FACTION_ACTION.toString()), 0, 1000).hits().stream().map(Search.Hit::ref).toList();
        powers = FactionPowers.of(game);
    }

    @Test
    void everyFactionHasSome() {
        Map<String, TreeSet<String>> byFaction = list.stream().flatMap(power -> powers.getOrDefault(power, List.of()).stream()
                .map(faction -> Map.entry(faction.name(), power.name())))
                .collect(groupingBy(Map.Entry::getKey, TreeMap::new, mapping(Map.Entry::getValue, toCollection(TreeSet::new))));

        assertThat(byFaction.keySet()).containsExactlyInAnyOrderElementsOf(game.majorFactions().stream().map(one -> one.ref().name()).toList());
    }

    @Test
    void theListNamesWhoHasEach() {
        assertThat(list).filteredOn(power -> !powers.containsKey(power)).isEmpty();
    }

    @Test
    void whatStandsOnAFactionsPageStandsInTheList() {
        assertThat(game.majorFactions()).allSatisfy(faction -> assertThat(faction.actions()).allSatisfy(action -> assertThat(list)
                .anySatisfy(power -> {
                    assertThat(power.name()).isEqualTo(action.ref().name());
                    assertThat(powers.get(power)).contains(faction.ref());
                })));
    }

    /** By name: a power of two factions has a record for each of them, and one row in the list. */
    @Test
    void whatStandsInTheListStandsOnTheFactionsPage() {
        for (MajorFaction faction : game.majorFactions()) {
            Stream<Ref> there = Stream.concat(faction.actions().stream().map(FactionAction::ref), faction.otherPowers().stream().map(Power::ref));

            assertThat(there.map(Ref::name)).as(faction.ref().name())
                    .containsExactlyInAnyOrderElementsOf(list.stream().filter(power -> powers.get(power).contains(faction.ref())).map(Ref::name).toList());
        }
    }

    @Test
    void whatEverybodyCanDoIsNoPower() {
        assertThat(list).extracting(Ref::name).doesNotHaveDuplicates()
                .doesNotContain("Build Dam", "Remove Forest", "Clear Ridge", "Hire Doomwraith Hunter", "Officer", "Captain", "Marshal");
    }
}
