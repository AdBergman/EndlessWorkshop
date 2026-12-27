package ewshop.core.search;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.atelier.GameFile;
import ewshop.core.Thing;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Random;
import java.util.function.UnaryOperator;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIf;

/** How well a player finds the names of the real game. On a developer's machine only: the file is private. It prints no names. */
@EnabledIf("theRealFileIsHere")
class RealSearchTest {
    private static final Path FILE = Path.of("../local-data/game-data.sqlite");

    static boolean theRealFileIsHere() {
        return Files.exists(FILE);
    }

    @Test
    void aNameIsAmongTheFirstFiveAlsoWithASlip() {
        var things = GameFile.read(FILE).things();
        var search = new Search(things);
        List<String> all = things.byKey().values().stream().filter(Thing::listed).map(thing -> thing.ref().name()).distinct().sorted().toList();
        List<String> names = IntStream.range(0, all.size()).filter(place -> place % 20 == 0).mapToObj(all::get).filter(name -> name.length() > 4).toList();
        var random = new Random(1);

        double whole = percentFound(search, names, name -> name);
        double fiveLetters = percentFound(search, names, name -> name.substring(0, 5));
        double withASlip = percentFound(search, names, name -> new StringBuilder(name).deleteCharAt(random.nextInt(name.length())).toString());
        System.out.printf("search: %d names, in the first five: whole %.0f%%, five letters %.0f%%, one letter left out %.0f%%%n",
                names.size(), whole, fiveLetters, withASlip);

        assertThat(whole).isEqualTo(100);
        assertThat(fiveLetters).isGreaterThan(80);
        assertThat(withASlip).isGreaterThan(90);
    }

    private static double percentFound(Search search, List<String> names, UnaryOperator<String> typing) {
        long found = names.stream().filter(name -> search.find(typing.apply(name)).stream().limit(5).anyMatch(hit -> hit.ref().name().equals(name))).count();
        return 100.0 * found / names.size();
    }
}
