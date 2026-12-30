package ewshop;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.application.codex.Entry;
import ewshop.application.hint.Hint;
import ewshop.domain.District;
import ewshop.domain.Hero;
import ewshop.domain.Item;
import ewshop.domain.Ref;
import ewshop.domain.Resource;
import ewshop.domain.Technology;
import ewshop.domain.Treaty;
import ewshop.domain.Unit;
import ewshop.domain.faction.MajorFaction;
import ewshop.domain.faction.MinorFaction;
import ewshop.domain.quest.Event;
import ewshop.domain.quest.Quest;
import java.io.IOException;
import java.lang.reflect.ParameterizedType;
import java.lang.reflect.Type;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;

/** Keeps the borders of docs/backend/architecture.md that the compiler does not: those inside a module, and what comes along with another. */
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

    /**
     * The things of the core that api sends as a record of its own. Each answer that gets one adds its thing. A Building is not among them:
     * an improvement has a record of its own, but the row of a District holds its Building as it is.
     */
    private static final Set<Class<?>> HAS_A_RESPONSE = Set.of(District.class, Hero.class, Item.class, Resource.class, Technology.class, Treaty.class,
            Unit.class, Quest.class, Event.class, MajorFaction.class, MinorFaction.class, Entry.class, Hint.class);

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

    /** A new part of a thing must not reach the browser only because the domain has it. */
    @Test
    void noAnswerHoldsAThingThatHasAResponseOfItsOwn() throws Exception {
        var sent = new HashSet<Class<?>>();
        for (Path file : javaFiles()) {
            if (homeOf(file).equals("api/api") && file.toString().endsWith("Controller.java")) {
                Class<?> controller = Class.forName("ewshop.api." + file.getFileName().toString().replace(".java", ""));
                Stream.of(controller.getDeclaredMethods()).forEach(method -> addRecordsIn(method.getGenericReturnType(), sent));
            }
        }
        assertThat(sent).as("small values are shared, so the search has looked inside the answers").contains(Ref.class);
        assertThat(sent).doesNotContainAnyElementsOf(HAS_A_RESPONSE);
    }

    private static void addRecordsIn(Type type, Set<Class<?>> found) {
        switch (type) {
            case ParameterizedType generic -> {
                addRecordsIn(generic.getRawType(), found);
                Stream.of(generic.getActualTypeArguments()).forEach(argument -> addRecordsIn(argument, found));
            }
            case Class<?> one when one.isRecord() && found.add(one) ->
                    Stream.of(one.getRecordComponents()).forEach(part -> addRecordsIn(part.getGenericType(), found));
            case Class<?> one when one.isSealed() -> Stream.of(one.getPermittedSubclasses()).forEach(kind -> addRecordsIn(kind, found));
            default -> {}
        }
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
