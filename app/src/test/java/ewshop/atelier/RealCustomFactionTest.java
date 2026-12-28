package ewshop.atelier;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.core.EffectLine;
import ewshop.core.Ref;
import ewshop.core.faction.CustomFaction;
import ewshop.core.faction.CustomFaction.Choice;
import ewshop.core.faction.CustomFaction.Why;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIf;

/** What a player can put a faction together from, in Atelier's real file: on a developer's machine only: the file is private. */
@EnabledIf("theRealFileIsHere")
class RealCustomFactionTest {
    private static final Path FILE = Path.of("../local-data/game-data.sqlite");

    private static CustomFaction custom;
    private static List<Choice> traits;

    static boolean theRealFileIsHere() {
        return Files.exists(FILE);
    }

    @BeforeAll
    static void readTheGame() {
        custom = GameFile.read(FILE).customFaction();
        traits = custom.groups().stream().flatMap(group -> group.traits().stream()).toList();
    }

    @Test
    void everythingThatTheGameOffersIsThere() {
        assertThat(custom.points()).isEqualTo(100);
        assertThat(custom.affinities()).hasSize(8).allMatch(one -> one.points() >= 10 && one.points() <= 20 && one.text().isPresent());
        assertThat(custom.rosters()).hasSize(8).allMatch(one -> one.points() == 10);
        assertThat(custom.battleAffinities()).hasSize(10).allMatch(one -> one.points() == 10);
        assertThat(custom.battleAffinities()).filteredOn(one -> one.faction().isEmpty()).hasSize(2);
        assertThat(custom.populations()).isEqualTo(new CustomFaction.Populations(25, 0));
        assertThat(custom.noQuests()).isPresent();
        assertThat(custom.groups()).hasSize(13).filteredOn(group -> group.faction().isPresent()).hasSize(8);
        assertThat(traits).hasSize(68);
        assertThat(custom.forTheComputer()).hasSize(12).doesNotContainAnyElementsOf(traits.stream().map(one -> one.trait().ref()).toList());
    }

    @Test
    void whatCannotGoTogetherSaysSoOnBothSides() {
        assertThat(traits).allSatisfy(one -> assertThat(one.notWith())
                .allSatisfy(other -> assertThat(trait(other.name()).notWith()).contains(one.trait().ref())));
        int betweenTraits = traits.stream().mapToInt(one -> one.notWith().size()).sum() / 2;
        assertThat(betweenTraits + traits.stream().mapToInt(one -> one.notWithAffinity().size()).sum()).isEqualTo(24);
        assertThat(trait("Serfdom").notWithAffinity()).extracting(CustomFaction.ShutOut::why).containsOnly(Why.ALREADY_YOURS);
        assertThat(trait("Fencing").notWithAffinity()).extracting(CustomFaction.ShutOut::why).containsOnly(Why.NEVER);
        assertThat(trait("Stonework").notWithAffinity()).hasSize(7)
                .allMatch(one -> one.why() == Why.LATER && one.era().equals(Optional.of(2)));
    }

    /** What the game's own lines leave out or say wrongly. */
    @Test
    void aTraitSaysAllThatItDoes() {
        assertThat(lines("Thick Skulls")).anyMatch(line -> line.contains("50%") && line.contains("Science"));
        assertThat(lines("Sheer Brute Strength")).anyMatch(line -> line.endsWith("on Heroes"));
        assertThat(lines("Trade War")).anyMatch(line -> line.contains("5%"));
        assertThat(lines("Cleansing Fire")).contains("+20 Influence per Era");
        assertThat(lines("Council Clergy Seat")).noneMatch(line -> line.contains("Quest")).anyMatch(line -> line.contains("once you have"));
        assertThat(lines("Emotional Intelligence")).anyMatch(line -> line.contains("Declarations"));
        assertThat(traits).filteredOn(one -> one.trait().text().isEmpty() && one.trait().effects().isEmpty()).isEmpty();
    }

    @Test
    void aTraitSaysWhatItTakesAway() {
        assertThat(trait("Ever Fighting").closes()).hasSize(8);
        assertThat(trait("Barter System").closes()).extracting(Ref::name).containsExactlyInAnyOrder("Merchant's House", "Currency");
        assertThat(trait("Scientific Charter").closes()).isEmpty();
    }

    private Choice trait(String name) {
        return traits.stream().filter(one -> one.trait().ref().name().equals(name)).findFirst().orElseThrow();
    }

    /** Those of the tooltip, and what is right instead. */
    private List<String> lines(String trait) {
        return trait(trait).trait().effects().stream()
                .flatMap(line -> Stream.concat(Stream.of(line.words()), line.really().stream().map(EffectLine.Amount::amount))).toList();
    }
}
