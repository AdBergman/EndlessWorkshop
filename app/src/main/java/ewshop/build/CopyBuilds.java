package ewshop.build;

import java.io.PrintStream;
import java.sql.SQLException;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.logging.LogManager;
import org.springframework.boot.logging.LogLevel;
import org.springframework.boot.logging.LoggingSystem;
import org.springframework.core.NestedExceptionUtils;

/**
 * Copies the visitors' builds from one database to another: from the old site's Neon to site.sqlite when the site moves, back again on the way
 * back, and from one file to another. It adds the builds that the other side does not have, each one whole or not at all, and never changes or
 * deletes one. Then it reads both sides again and compares every build. It can be run again at any time, also after it broke off.
 *
 * <p>The log of a release is public. So this prints numbers only: no link, no name, no word of the connection, and no message of an error.
 *
 * <pre>java --enable-native-access=ALL-UNNAMED -Dloader.main=ewshop.build.CopyBuilds -cp app.jar \
 *   org.springframework.boot.loader.launch.PropertiesLauncher neon /data/site/site.sqlite</pre>
 */
final class CopyBuilds {
    private static final String USAGE = "Usage: CopyBuilds <from> <to>. Each is a file or \"neon\", which needs "
            + String.join(", ", Side.SETTINGS) + ".";

    /** The old site still runs during the first copy, and a visitor can save a build in the meantime. */
    private static final int MOST_ROUNDS = 5;

    private CopyBuilds() {}

    public static void main(String[] args) {
        LoggingSystem.get(CopyBuilds.class.getClassLoader()).setLogLevel(LoggingSystem.ROOT_LOGGER_NAME, LogLevel.OFF);
        LogManager.getLogManager().reset();
        System.exit(run(List.of(args), System.getenv(), System.out));
    }

    /** @return 0 only when every build of the first side stands on the second one as it is */
    static int run(List<String> sides, Map<String, String> settings, PrintStream out) {
        boolean canConnect = !sides.contains(Side.NEON) || settings.keySet().containsAll(Side.SETTINGS);
        if (sides.size() != 2 || sides.getFirst().equals(sides.getLast()) || !canConnect) {
            out.println(USAGE);
            return 2;
        }
        try (Side from = Side.toRead(sides.getFirst(), settings); Side to = Side.toFill(sides.getLast(), settings)) {
            return copy(from, to, out) ? 0 : 1;
        } catch (RuntimeException e) {
            out.println("Failed: " + kindOf(e));
            return 1;
        }
    }

    private static boolean copy(Side from, Side to, PrintStream out) {
        int added = 0;
        for (int round = 1; ; round++) {
            Side.Builds source = from.read();
            Side.Builds target = to.read();
            List<SavedBuild> missing = source.byLink().values().stream().filter(build -> !target.byLink().containsKey(build.uuid())).toList();
            if (missing.isEmpty() || round == MOST_ROUNDS) {
                return report(source, target, added, out);
            }
            added += (int) missing.stream().filter(to::add).count();
        }
    }

    private static boolean report(Side.Builds source, Side.Builds target, int added, PrintStream out) {
        int all = source.byLink().size();
        long equal = source.byLink().values().stream().filter(build -> build.equals(target.byLink().get(build.uuid()))).count();
        long onlyThere = target.byLink().keySet().stream().filter(link -> !source.byLink().containsKey(link)).count();
        out.printf("%d builds, %d equal, %d added, %d only on the other side, %d without a name, %d steps without a technology%n",
                all, equal, added, onlyThere, source.withoutName(), source.withoutTechnology());
        // The site has always had builds. None at all means that this is the wrong database.
        return all > 0 && equal == all;
    }

    /** What went wrong, in words that say nothing about the builds or where they are. */
    private static String kindOf(RuntimeException e) {
        Throwable cause = NestedExceptionUtils.getMostSpecificCause(e);
        String kind = cause.getClass().getSimpleName();
        return cause instanceof SQLException sql ? kind + " " + Objects.requireNonNullElse(sql.getSQLState(), "" + sql.getErrorCode()) : kind;
    }
}
