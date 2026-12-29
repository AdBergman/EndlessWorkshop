package ewshop;

import static java.util.Comparator.comparingInt;
import static org.assertj.core.api.Assertions.assertThat;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;

/** Keeps the borders of docs/backend/rebuild-architecture.md. */
class ArchitectureTest {
    private static final Path SOURCES = Path.of("src/main/java/ewshop");
    private static final Pattern OURS = Pattern.compile("\\bewshop\\.((?:[a-z]\\w*\\.)+)[A-Z*]");
    private static final Pattern FRAMEWORK =
            Pattern.compile("\\b(org\\.springframework|jakarta|java\\.sql|javax\\.sql|tools\\.jackson|com\\.fasterxml\\.jackson)\\.");
    private static final Pattern SQL = Pattern.compile("JdbcClient|JdbcTemplate|java\\.sql");

    /** A line is for the packages inside it too, unless they have their own: "a.b" and "a.c" use each other only if their lines say so. */
    private static final Map<String, Set<String>> MAY_USE = Map.of(
            "Application", Set.of(),
            "domain", Set.of(),
            "application", Set.of("domain"),
            "gamefile", Set.of("domain"),
            "api", Set.of("domain", "application"),
            "web", Set.of("domain", "application"),
            "config", Set.of("domain", "application", "gamefile", "api", "web"));
    /** Plain Java: no framework in them. */
    private static final Set<String> INSIDE = Set.of("domain", "application");

    /** Without this a new package, or one with a new name, would be checked by nobody. Beside the packages stands only the start. */
    @Test
    void theTableHasEveryPackageAndNoOther() throws IOException {
        assertThat(javaFiles().stream().map(ArchitectureTest::homeOf).distinct()).containsExactlyInAnyOrderElementsOf(MAY_USE.keySet());
    }

    @Test
    void everyPackageUsesOnlyWhatItMay() throws IOException {
        var broken = new ArrayList<String>();
        for (Path file : javaFiles()) {
            String home = homeOf(file);
            String code = Files.readString(file);
            OURS.matcher(code).results().map(found -> inTheTable(found.group(1))).distinct()
                    .filter(used -> !used.equals(home) && !MAY_USE.getOrDefault(home, Set.of()).contains(used))
                    .forEach(used -> broken.add(file + " uses " + used));
            if (INSIDE.contains(home) && FRAMEWORK.matcher(code).find()) {
                broken.add(file + " uses a framework");
            }
            if (!home.equals("gamefile") && SQL.matcher(code).find()) {
                broken.add(file + " talks to a database");
            }
        }
        assertThat(broken).isEmpty();
    }

    private static String homeOf(Path file) {
        return inTheTable(SOURCES.relativize(file).toString().replace(File.separatorChar, '.').replaceFirst("java$", ""));
    }

    /** @param name of a package, with a dot at its end. It comes back as it is when the table does not know it */
    private static String inTheTable(String name) {
        return MAY_USE.keySet().stream().filter(known -> name.startsWith(known + ".")).max(comparingInt(String::length)).orElse(name);
    }

    private static List<Path> javaFiles() throws IOException {
        try (var files = Files.walk(SOURCES)) {
            return files.filter(file -> file.toString().endsWith(".java")).toList();
        }
    }
}
