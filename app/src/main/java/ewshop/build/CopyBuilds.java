package ewshop.build;

import java.io.IOException;
import java.io.PrintStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.SQLException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.UUID;
import java.util.logging.LogManager;
import java.util.stream.Collectors;
import org.springframework.boot.logging.LogLevel;
import org.springframework.boot.logging.LoggingSystem;
import org.springframework.core.NestedExceptionUtils;
import org.sqlite.SQLiteErrorCode;
import org.sqlite.SQLiteException;

/**
 * Copies the visitors' builds from one database to another: from the old site's Neon to site.sqlite when the site moves, back again on the way
 * back, and from one file to another. It adds the builds that the other side does not have, each one whole or not at all, and never changes or
 * deletes one. Then it reads the other side again and compares every build. It can be run again at any time, also after it broke off.
 *
 * <p>The log of a release is public. So this prints numbers and kinds of errors only: no link, no name, no word of the connection. The links of
 * builds that the other side refused are in a file beside the one that is filled, or read when Neon is filled: {@code site.sqlite.refused}.
 *
 * <pre>java --enable-native-access=ALL-UNNAMED -Dloader.main=ewshop.build.CopyBuilds -cp app.jar \
 *   org.springframework.boot.loader.launch.PropertiesLauncher neon /data/site/site.sqlite</pre>
 */
final class CopyBuilds {
    private static final String USAGE = "Usage: CopyBuilds <from> <to>. Each is a file or \"neon\", which needs "
            + String.join(", ", Side.SETTINGS) + ".";

    private CopyBuilds() {}

    public static void main(String[] args) {
        LoggingSystem.get(CopyBuilds.class.getClassLoader()).setLogLevel(LoggingSystem.ROOT_LOGGER_NAME, LogLevel.OFF);
        LogManager.getLogManager().reset();
        System.exit(run(List.of(args), System.getenv(), System.out));
    }

    /** @return 0 only when every build that the first side had at the start stands on the second one as it is */
    static int run(List<String> sides, Map<String, String> settings, PrintStream out) {
        try {
            if (!canCopy(sides, settings)) {
                out.println(USAGE);
                return 2;
            }
            try (Side from = Side.toRead(sides.getFirst(), settings); Side to = Side.toFill(sides.getLast(), settings)) {
                String file = sides.getLast().equals(Side.NEON) ? sides.getFirst() : sides.getLast();
                return copy(from, to, Path.of(file + ".refused"), out) ? 0 : 1;
            }
        } catch (IOException | RuntimeException e) {
            out.println("Failed: " + kindOf(e));
            return 1;
        }
    }

    private static boolean canCopy(List<String> sides, Map<String, String> settings) throws IOException {
        return sides.size() == 2 && !isSame(Path.of(sides.getFirst()), Path.of(sides.getLast()))
                && (!sides.contains(Side.NEON) || settings.keySet().containsAll(Side.SETTINGS));
    }

    private static boolean isSame(Path from, Path to) throws IOException {
        return from.equals(to) || Files.exists(from) && Files.exists(to) && Files.isSameFile(from, to);
    }

    private static boolean copy(Side from, Side to, Path listOfRefused, PrintStream out) throws IOException {
        Side.Builds source = from.read();
        Set<UUID> there = Set.copyOf(to.read().byLink.keySet());
        List<SavedBuild> missing = source.byLink.values().stream().filter(build -> !there.contains(build.uuid())).toList();
        Map<UUID, String> refused = add(missing, to);
        Side.Builds target = to.read();

        int all = source.byLink.size();
        long equal = source.byLink.values().stream().filter(build -> build.equals(target.byLink.get(build.uuid()))).count();
        long onlyThere = target.byLink.keySet().stream().filter(link -> !source.byLink.containsKey(link)).count();
        out.printf("%d builds, %d equal, %d added, %d only on the other side, %d without a name, %d steps without a technology%n",
                all, equal, missing.size() - refused.size(), onlyThere, source.withoutName, source.withoutTechnology);
        refused.values().stream().collect(Collectors.groupingBy(kind -> kind, TreeMap::new, Collectors.counting()))
                .forEach((kind, count) -> out.printf("%d refused: %s%n", count, kind));
        Files.write(listOfRefused, refused.entrySet().stream().map(build -> build.getKey() + " " + build.getValue()).toList());
        // The site has always had builds. None at all means that this is the wrong database.
        return all > 0 && equal == all;
    }

    /** @return the links of those that the other side refused, with the kind of refusal */
    private static Map<UUID, String> add(List<SavedBuild> builds, Side to) {
        var refused = new LinkedHashMap<UUID, String>();
        for (SavedBuild build : builds) {
            try {
                to.add(build);
            } catch (RuntimeException e) {
                if (!isAboutThisBuild(e)) {
                    throw e;
                }
                refused.put(build.uuid(), kindOf(e));
            }
        }
        return refused;
    }

    /** It has a value that the database cannot store, or breaks a rule of the table. Anything else would happen to the next build too. */
    private static boolean isAboutThisBuild(RuntimeException e) {
        return switch (NestedExceptionUtils.getMostSpecificCause(e)) {
            case SQLiteException sqlite -> sqlite.getErrorCode() == SQLiteErrorCode.SQLITE_CONSTRAINT.code;
            case SQLException sql -> sql.getSQLState() != null && (sql.getSQLState().startsWith("22") || sql.getSQLState().startsWith("23"));
            default -> false;
        };
    }

    /** What went wrong, in words that say nothing about the builds or where they are. */
    private static String kindOf(Exception e) {
        Throwable cause = NestedExceptionUtils.getMostSpecificCause(e);
        return switch (cause) {
            case SQLiteException sqlite -> sqlite.getResultCode().name();
            case SQLException sql -> sql.getClass().getSimpleName() + " " + sql.getSQLState();
            default -> cause.getClass().getSimpleName();
        };
    }
}
