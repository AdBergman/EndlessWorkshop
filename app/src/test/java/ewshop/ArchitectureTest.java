package ewshop;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;

/** Keeps the borders of docs/backend/rebuild-architecture.md that the compiler does not: those inside a module, and what comes along with another. */
class ArchitectureTest {
    private static final Path ROOT = Path.of("..");
    private static final Pattern OURS = Pattern.compile("\\bewshop\\.([a-z]\\w*)\\.");
    /** java.sql is a part of Java, and app sees Spring's part for databases because gamefile brings it. */
    private static final Pattern SQL = Pattern.compile("\\b(org\\.springframework\\.jdbc|javax?\\.sql)\\.");

    /** Every package in its module, and what it must not use although it could. */
    private static final Map<String, Set<String>> MUST_NOT_USE = Map.of(
            "core/domain", Set.of("application"),
            "core/application", Set.of(),
            "gamefile/gamefile", Set.of("application"),
            "api/api", Set.of(),
            "app/web", Set.of("gamefile", "api", "config"),
            "app/config", Set.of(),
            "app/Application.java", Set.of());

    /** A new package has to be entered in the table, or nobody would check it. One in the wrong module would escape the compiler. */
    @Test
    void theTableHasEveryPackageAndNoOther() throws IOException {
        assertThat(javaFiles().stream().map(ArchitectureTest::homeOf).distinct()).containsExactlyInAnyOrderElementsOf(MUST_NOT_USE.keySet());
    }

    @Test
    void noPackageUsesWhatItMustNot() throws IOException {
        var broken = new ArrayList<String>();
        for (Path file : javaFiles()) {
            String home = homeOf(file);
            String code = Files.readString(file);
            OURS.matcher(code).results().map(found -> found.group(1)).distinct()
                    .filter(used -> MUST_NOT_USE.getOrDefault(home, Set.of()).contains(used))
                    .forEach(used -> broken.add(file + " uses " + used));
            if (!home.equals("gamefile/gamefile") && SQL.matcher(code).find()) {
                broken.add(file + " talks to a database");
            }
        }
        assertThat(broken).isEmpty();
    }

    /** The module and the package, such as core/domain. */
    private static String homeOf(Path file) {
        Path inside = ROOT.relativize(file);
        return inside.getName(0) + "/" + inside.getName(5);
    }

    private static List<Path> javaFiles() throws IOException {
        var files = new ArrayList<Path>();
        for (Path module : modules()) {
            try (var inside = Files.walk(module.resolve("src/main/java/ewshop"))) {
                inside.filter(file -> file.toString().endsWith(".java")).forEach(files::add);
            }
        }
        return files;
    }

    private static List<Path> modules() throws IOException {
        try (var folders = Files.list(ROOT)) {
            return folders.filter(folder -> Files.exists(folder.resolve("pom.xml"))).toList();
        }
    }
}
