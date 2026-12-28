package ewshop.build;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Objects;
import java.util.Random;
import java.util.UUID;
import java.util.stream.IntStream;

/** Builds in every shape that years of visitors can have left behind. The same ones in each run. */
final class InventedBuilds {
    private static final List<String> FACTIONS = List.of("KIN", "Tahuk", "Faction_Reed", "Millers", "Last Lords ");
    private static final List<String> TECHNOLOGIES = List.of("Tech_A", "Endless Wick", "Reed_Technology_09_v2", "Rope",
            "Tech_That_Never_Was_In_Any_Game",
            "Technology_With_A_Name_That_Goes_On_Until_Nobody_Reads_It_Any_More_And_Then_A_Little_Further_Still");

    private InventedBuilds() {}

    /** @param first the number of the first one, so that two calls can give different builds */
    static List<SavedBuild> builds(int first, int count) {
        return IntStream.range(first, first + count).mapToObj(InventedBuilds::build).toList();
    }

    /** For the old site's table, which allows more. */
    static List<SavedBuild> withoutNameOrTechnology() {
        return List.of(new SavedBuild(link(-1), null, "KIN", List.of("Tech_A"), time(1)),
                new SavedBuild(link(-2), "Holes", "KIN", Arrays.asList(null, "Tech_A", null, "Rope"), time(2)),
                new SavedBuild(link(-3), "Only a hole", "KIN", Collections.singletonList(null), time(3)));
    }

    /** The one change that is allowed: what the old site does not show either. */
    static SavedBuild asItGoesOver(SavedBuild build) {
        return new SavedBuild(build.uuid(), Objects.requireNonNullElse(build.name(), ""), build.selectedFaction(),
                build.techIds().stream().filter(Objects::nonNull).toList(), build.createdAt());
    }

    private static SavedBuild build(int number) {
        var random = new Random(number);
        String faction = FACTIONS.get(random.nextInt(FACTIONS.size()));
        List<String> steps = random.ints(random.nextInt(60), 0, TECHNOLOGIES.size()).mapToObj(TECHNOLOGIES::get).toList();
        return switch (number % 100) {
            case 1 -> new SavedBuild(link(number), "", faction, List.of(), LocalDateTime.of(2026, 2, 14, 12, 0));
            case 2 -> new SavedBuild(link(number), "Größe, 漢字 und 🏹", faction, List.of("Tech_Ä", "漢", "🏹", "Tech_A"), time(number));
            case 3 -> new SavedBuild(link(number), "'; DROP TABLE tech_build; --", faction,
                    List.of("\"", "\\", "a\nb", "%s", ":id", "?", "", " "), time(number));
            case 4 -> new SavedBuild(link(number), " Deploy smoke ", faction, List.of("Tech_A", "Tech_A", "Tech_A"), time(number));
            case 5 -> new SavedBuild(link(number), "n".repeat(255), "f".repeat(255), List.of("t".repeat(255), "Rope"), time(number));
            case 6 -> new SavedBuild(link(number), "Everything", faction, longList(random), time(number));
            default -> new SavedBuild(link(number), "Build " + number, faction, steps, time(number));
        };
    }

    private static List<String> longList(Random random) {
        var steps = new ArrayList<String>();
        random.ints(512, 0, TECHNOLOGIES.size()).forEach(place -> steps.add(TECHNOLOGIES.get(place)));
        return steps;
    }

    private static UUID link(int number) {
        return new UUID(0x5a1f0c1e00004000L, 0x8000000000000000L + number);
    }

    /** The old site keeps millionths of a second, the new one thousandths, and some times end with a full minute. */
    private static LocalDateTime time(int number) {
        return LocalDateTime.of(2025, 11, 3, 20, 15).plusMinutes(number).plusNanos(number % 3 * 123_456_000L);
    }
}
