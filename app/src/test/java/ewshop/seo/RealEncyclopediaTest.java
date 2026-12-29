package ewshop.seo;

import static java.util.stream.Collectors.counting;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.toSet;
import static org.assertj.core.api.Assertions.assertThat;

import ewshop.application.old.OldAddress;
import ewshop.application.old.OldAddress.Lost;
import ewshop.application.old.OldQuests;
import ewshop.domain.GameData;
import ewshop.domain.Ref;
import ewshop.domain.Thing;
import ewshop.domain.faction.MajorFaction;
import ewshop.domain.faction.MinorFaction;
import ewshop.gamefile.GameFile;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.TreeMap;
import java.util.stream.Stream;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.junit.jupiter.api.condition.EnabledIf;

/** Every address of the old encyclopedia against Atelier's real file, on a developer's machine only: the file is private. It prints counts. */
@EnabledIf("theRealFileIsHere")
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class RealEncyclopediaTest {
    static final Path FILE = Path.of("../local-data/game-data.sqlite");

    private enum Fate { STAYS, LEADS_ON, GONE }

    private GameData game;
    private Addresses addresses;
    private Map<String, OldAddress> old;

    static boolean theRealFileIsHere() {
        return Files.exists(FILE);
    }

    @BeforeAll
    void read() {
        game = GameFile.read(FILE);
        addresses = new Addresses(game);
        old = new TreeMap<>(OldAddress.all());
    }

    /** For 1.0.258. A difference in another version needs a reason: something has left the game, or has another key. */
    @Test
    void everyOldAddressStaysOrLeadsOnOrIsGone() {
        Map<String, Map<Fate, Long>> byList = old.keySet().stream()
                .collect(groupingBy(Addresses::listIn, TreeMap::new, groupingBy(this::fateOf, TreeMap::new, counting())));
        System.out.println("old addresses " + byList);

        assertThat(old.keySet().stream().collect(groupingBy(this::fateOf, counting())))
                .isEqualTo(Map.of(Fate.STAYS, 1711L, Fate.LEADS_ON, 461L, Fate.GONE, 319L));
    }

    /** Also the goals that the list names by hand must still be there. */
    @Test
    void whatIsGoneHasItsNameUnlessTheOldSiteMadeItUp() {
        Set<String> madeUp = Set.of("improvements/city-center-vi", "improvements/city-center-vii");
        old.forEach((address, meant) -> assertThat(meant.lost().isPresent()).as(address).isEqualTo(fateOf(address) == Fate.GONE
                && !madeUp.contains(address) && !address.startsWith("actions/") && !address.startsWith("bonuses/")));
        assertThat(old.values().stream().flatMap(meant -> Stream.concat(meant.today().stream(), meant.lost().flatMap(Lost::goal).stream())))
                .allMatch(goal -> addresses.find(goal).isPresent());
    }

    @Test
    void whatLeadsOnDoesSoInOneStep() {
        OldQuests quests = OldQuests.of(game.quests().quests());
        Set<String> factions = Stream.concat(game.majorFactions().stream().map(MajorFaction::ref), game.minorFactions().stream().map(MinorFaction::ref))
                .map(Ref::key).collect(toSet());

        assertThat(old.keySet()).filteredOn(address -> fateOf(address) == Fate.LEADS_ON).allSatisfy(address -> {
            String today = addresses.thingAt(address).map(addresses::of).orElseThrow();
            if (today.startsWith("/quests/")) {
                String quest = today.substring("/quests/".length());
                assertThat(quests.find(quest)).map(Ref::key).contains(quest);
            } else if (today.startsWith("/factions/")) {
                assertThat(factions).contains(today.substring("/factions/".length()).replace("#gets", ""));
            } else {
                assertThat(fateOf(today.substring("/encyclopedia/".length()))).isEqualTo(Fate.STAYS);
            }
        });
    }

    @Test
    void everyThingHasOneAddressAndNoTwoTheSame() {
        List<Ref> things = game.things().byKey().values().stream().map(Thing::ref).toList();
        List<Ref> withTheirOwn = things.stream().filter(thing -> addresses.find(thing.key()).equals(Optional.of(thing))).toList();
        System.out.printf("things: %d, with an address of their own %d%n", things.size(), withTheirOwn.size());

        assertThat(withTheirOwn).extracting(addresses::of).doesNotHaveDuplicates()
                .allMatch(address -> address.matches("/encyclopedia/[a-z]+(/[a-z0-9]+(-[a-z0-9]+)*){1,2}"
                        + "|/(factions|quests|quests/events)/\\w+(#gets)?|/codex\\?view=entry&entry=[\\w%]+|/heroes\\?open=\\w+"));
        assertThat(things).filteredOn(thing -> !withTheirOwn.contains(thing)).allSatisfy(thing -> {
            Ref shown = addresses.find(thing.key()).orElseThrow();
            assertThat(withTheirOwn).as("the first level, or the quest that the old site showed").contains(shown);
            assertThat(addresses.of(thing)).isEqualTo(addresses.of(shown));
        });
    }

    private Fate fateOf(String address) {
        return addresses.thingAt(address).map(addresses::of).map(today -> today.equals("/encyclopedia/" + address) ? Fate.STAYS : Fate.LEADS_ON)
                .orElse(Fate.GONE);
    }
}
