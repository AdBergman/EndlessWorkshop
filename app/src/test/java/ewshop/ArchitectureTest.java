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

/** Keeps the borders of docs/backend/rebuild-architecture.md. Old packages are not checked; they are on their way out. */
class ArchitectureTest {
    private static final Path SOURCES = Path.of("src/main/java/ewshop");
    private static final Pattern OURS = Pattern.compile("\\bewshop\\.(\\w+)\\.");
    private static final Pattern FRAMEWORK = Pattern.compile("import (org\\.springframework|java\\.sql|javax\\.sql|tools\\.jackson)");
    private static final Pattern SQL = Pattern.compile("JdbcClient|JdbcTemplate|java\\.sql");

    private static final Map<String, Set<String>> MAY_USE = Map.of(
            "core", Set.of(),
            "atelier", Set.of("core"),
            "web", Set.of("core"),
            "encyclopedia", Set.of("core"),
            "build", Set.of("core"),
            "platform", Set.of("core", "atelier"));

    @Test
    void everyPackageUsesOnlyWhatItMay() throws IOException {
        var broken = new ArrayList<String>();
        for (var border : MAY_USE.entrySet()) {
            String home = border.getKey();
            for (Path file : javaFilesIn(home)) {
                String code = Files.readString(file);
                OURS.matcher(code).results().map(found -> found.group(1)).distinct()
                        .filter(used -> !used.equals(home) && !border.getValue().contains(used))
                        .forEach(used -> broken.add(file + " uses " + used));
                if (home.equals("core") && FRAMEWORK.matcher(code).find()) {
                    broken.add(file + " uses a framework");
                }
                if (Set.of("core", "web", "encyclopedia").contains(home) && SQL.matcher(code).find()) {
                    broken.add(file + " talks to a database");
                }
            }
        }
        assertThat(broken).isEmpty();
    }

    private static List<Path> javaFilesIn(String home) throws IOException {
        Path folder = SOURCES.resolve(home);
        if (!Files.exists(folder)) {
            return List.of();
        }
        try (var files = Files.walk(folder)) {
            return files.filter(file -> file.toString().endsWith(".java")).toList();
        }
    }
}
