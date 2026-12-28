package ewshop.build;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.PrintStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.TimeUnit;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import tools.jackson.databind.json.JsonMapper;

/**
 * The rules of the copy, for every way that it goes: nothing changed, nothing deleted, every difference found. The ways from and to the old
 * site's Postgres run on GitHub only, where one stands beside the tests.
 */
class CopyBuildsTest {
    private static final String POSTGRES_IS_HERE = "TEST_POSTGRES";
    private static final List<SavedBuild> BUILDS = InventedBuilds.builds(0, 2000);
    /** It has every step once. */
    private static final SavedBuild PLAIN = new SavedBuild(UUID.fromString("5a1f0c1e-1111-4000-8000-000000000001"), "Plain", "KIN",
            List.of("Tech_1", "Tech_2", "Tech_3"), LocalDateTime.of(2026, 2, 14, 12, 0));

    @TempDir Path folder;

    private enum Way {
        FROM_FILE_TO_FILE, FROM_POSTGRES_TO_FILE, FROM_FILE_TO_POSTGRES;

        static Stream<Way> all() {
            return System.getenv(POSTGRES_IS_HERE) == null ? Stream.of(FROM_FILE_TO_FILE) : Stream.of(values());
        }

        Place from(Path folder) {
            return this == FROM_POSTGRES_TO_FILE ? Place.postgres() : Place.file(folder.resolve("from.sqlite"));
        }

        Place to(Path folder) {
            return this == FROM_FILE_TO_POSTGRES ? Place.postgres() : Place.file(folder.resolve("to.sqlite"));
        }
    }

    private record Copied(int code, String said) {}

    static Stream<Way> ways() {
        return Way.all();
    }

    @ParameterizedTest
    @MethodSource("ways")
    void everyBuildGoesOverAsAVisitorSeesItAndASecondRunAddsNothing(Way way) {
        Place from = way.from(folder);
        Place to = way.to(folder);
        from.save(BUILDS);
        List<String> before = from.everything();
        from.forbidChanges();
        to.forbidChanges();

        Copied first = copy(from, to);
        List<String> after = to.everything();
        Copied second = copy(from, to);

        assertThat(first).isEqualTo(new Copied(0, line(2000, 2000, 2000, 0)));
        assertThat(second).isEqualTo(new Copied(0, line(2000, 2000, 0, 0)));
        assertThat(inOrder(to)).isEqualTo(inOrder(from)).hasSize(2000);
        assertThat(from.everything()).isEqualTo(before);
        assertThat(to.everything()).isEqualTo(after);
    }

    /** The one half of what the test above needs: the invented builds stand in the first place as they were invented. */
    @Test
    void theFileOfTheSiteHasTheBuildsThatWereSaved() {
        Place file = Place.file(folder.resolve("from.sqlite"));
        file.save(BUILDS);

        assertThat(inOrder(file)).isEqualTo(BUILDS);
    }

    /** Broken off after 700, and one more that breaks off between its steps. */
    @ParameterizedTest
    @MethodSource("ways")
    void aCopyThatBrokeOffGoesOnAndLeavesNoHalfBuild(Way way) {
        Place from = way.from(folder);
        Place to = way.to(folder);
        from.save(BUILDS);
        from.save(List.of(PLAIN));
        to.refuseBuildsAfter(700);

        assertThat(copy(from, to)).isEqualTo(new Copied(1, line(2001, 700, 700, 0)));
        to.allowEverything();
        to.refuseStep("Tech_2");
        assertThat(copy(from, to)).isEqualTo(new Copied(1, line(2001, 2000, 1300, 0)));
        assertThat(to.shown()).doesNotContainKey(PLAIN.uuid());
        to.allowEverything();
        assertThat(copy(from, to)).isEqualTo(new Copied(0, line(2001, 2001, 1, 0)));
        assertThat(to.shown()).isEqualTo(from.shown());
    }

    /** A visitor saves on the new site, and it goes back to the old one. The old site saves too, and that comes over again. */
    @ParameterizedTest
    @MethodSource("ways")
    void whatIsSavedOnEitherSideLaterGoesToTheOther(Way way) {
        Place from = way.from(folder);
        Place to = way.to(folder);
        from.save(BUILDS);
        copy(from, to);

        to.save(InventedBuilds.builds(2000, 50));
        assertThat(copy(from, to)).isEqualTo(new Copied(0, line(2000, 2000, 0, 50)));
        assertThat(copy(to, from)).isEqualTo(new Copied(0, line(2050, 2050, 50, 0)));
        from.save(InventedBuilds.builds(2050, 20));
        assertThat(copy(from, to)).isEqualTo(new Copied(0, line(2070, 2070, 20, 0)));

        assertThat(to.shown()).isEqualTo(from.shown()).hasSize(2070);
    }

    static Stream<Arguments> differences() {
        String here = " WHERE build_id = (SELECT id FROM {builds} WHERE name = 'Plain')";
        return Way.all().flatMap(way -> Stream.of(
                "UPDATE {builds} SET name = 'plain' WHERE name = 'Plain'",
                "UPDATE {builds} SET faction = 'Kin' WHERE name = 'Plain'",
                "UPDATE {builds} SET created_at = '2026-02-14T12:00:00.000001' WHERE name = 'Plain'",
                "UPDATE {steps} SET {technology} = 'tech_2'" + here + " AND {technology} = 'Tech_2'",
                "UPDATE {steps} SET {technology} = CASE {technology} WHEN 'Tech_1' THEN 'Tech_3' WHEN 'Tech_3' THEN 'Tech_1' "
                        + "ELSE {technology} END" + here,
                "DELETE FROM {steps}" + here + " AND {technology} = 'Tech_3'",
                "DELETE FROM {steps}" + here).map(change -> Arguments.of(way, change)));
    }

    /** It is found, and it stays: nobody knows which of the two is right. What is missing comes over all the same. */
    @ParameterizedTest
    @MethodSource("differences")
    void aBuildThatDiffersIsFoundAndLeftAsItIs(Way way, String change) {
        Place from = way.from(folder);
        Place to = way.to(folder);
        from.save(InventedBuilds.builds(0, 10));
        from.save(List.of(PLAIN));
        copy(from, to);
        to.run(change);
        from.save(InventedBuilds.builds(10, 5));
        SavedBuild different = to.shown().get(PLAIN.uuid());
        List<String> before = from.everything();
        from.forbidChanges();
        to.forbidChanges();

        assertThat(different).isNotNull().isNotEqualTo(PLAIN);
        assertThat(copy(from, to)).isEqualTo(new Copied(1, line(16, 15, 5, 0)));
        assertThat(copy(to, from)).isEqualTo(new Copied(1, line(16, 15, 0, 0)));
        assertThat(to.shown().get(PLAIN.uuid())).isEqualTo(different);
        assertThat(from.everything()).isEqualTo(before);
    }

    /** The old site still runs during the first copy. The lock holds the copy after it has read, and a second is enough for a visitor. */
    @Test
    void aBuildThatIsSavedDuringTheCopyComesOverToo() throws Exception {
        Place from = Place.file(folder.resolve("from.sqlite"));
        Place to = Place.file(folder.resolve("to.sqlite"));
        from.save(InventedBuilds.builds(0, 10));
        to.run("BEGIN IMMEDIATE");
        var done = new ArrayList<Copied>();
        Thread copying = Thread.ofPlatform().start(() -> done.add(copy(from, to)));
        Thread.sleep(1000);
        from.save(List.of(PLAIN));
        to.run("COMMIT");
        copying.join();

        assertThat(done).containsExactly(new Copied(0, line(11, 11, 11, 0)));
    }

    /** The code of the site opens them: the file is one that it takes. */
    @Test
    void theSiteOpensWhatWasCopied() {
        Place from = Place.file(folder.resolve("from.sqlite"));
        from.save(BUILDS);
        Path made = folder.resolve("made-by-the-copy.sqlite");

        assertThat(run(from.name(), made.toString(), Map.of()).code()).isZero();
        var site = new SavedBuilds(JdbcClient.create(new DriverManagerDataSource("jdbc:sqlite:" + made)), JsonMapper.shared());
        assertThat(BUILDS.subList(0, 110)).allSatisfy(build -> assertThat(site.find(build.uuid())).contains(build));
    }

    /** The site it was stopped on had no time to put its newest rows into the file itself. */
    @Test
    void theNewestRowsBesideTheFileComeToo() throws IOException {
        Place running = Place.file(folder.resolve("running.sqlite"));
        running.save(InventedBuilds.builds(0, 10));
        for (String part : List.of("", "-wal")) {
            Files.copy(Path.of(running.name() + part), folder.resolve("moved.sqlite" + part));
        }

        assertThat(run(folder.resolve("moved.sqlite").toString(), folder.resolve("to.sqlite").toString(), Map.of()))
                .isEqualTo(new Copied(0, line(10, 10, 10, 0)));
    }

    @Test
    void aFileThatIsNotThereIsNeverMade() throws IOException {
        assertThat(run(folder.resolve("no.sqlite").toString(), folder.resolve("to.sqlite").toString(), Map.of()).code()).isEqualTo(1);
        assertThat(folder.resolve("no.sqlite")).doesNotExist();
        assertThat(run(folder.resolve("to.sqlite").toString(), folder.resolve("no/such/folder.sqlite").toString(), Map.of()).code()).isEqualTo(1);
        assertThat(folder.resolve("no")).doesNotExist();
    }

    /** The site has always had builds, so this is the wrong database. */
    @Test
    void aPlaceWithoutBuildsIsAFailure() {
        Place from = Place.file(folder.resolve("from.sqlite"));

        assertThat(run(from.name(), folder.resolve("to.sqlite").toString(), Map.of())).isEqualTo(new Copied(1, line(0, 0, 0, 0)));
    }

    @Test
    void whoeverAsksWronglyIsToldHow() {
        String file = folder.resolve("from.sqlite").toString();

        assertThat(Stream.of(run(file, file, Map.of()), run("neon", file, Map.of("DB_HOST", "localhost")), run(file, "neon", Map.of())))
                .allSatisfy(answer -> {
                    assertThat(answer.code()).isEqualTo(2);
                    assertThat(answer.said()).startsWith("Usage: ").doesNotContain("localhost");
                });
        assertThat(folder).isEmptyDirectory();
    }

    /** Nobody listens at that port of this computer. */
    @Test
    void anErrorSaysNothingAboutTheConnection() {
        Map<String, String> nowhere = Map.of("DB_HOST", "localhost", "DB_PORT", "1", "DB_NAME", "n", "DB_USER", "u", "DB_PASSWORD", "p");

        assertThat(run("neon", folder.resolve("to.sqlite").toString(), nowhere)).isEqualTo(new Copied(1, "Failed: ConnectException\n"));
    }

    @Test
    void aDamagedFileIsAFailure() throws IOException {
        Path damaged = Files.writeString(folder.resolve("from.sqlite"), "5a1f0c1e is no database".repeat(100));

        Copied answer = run(damaged.toString(), folder.resolve("to.sqlite").toString(), Map.of());

        assertThat(answer.code()).isEqualTo(1);
        assertThat(answer.said()).isEqualTo("Failed: SQLiteException 26\n");
    }

    /** The command itself, as a release starts it: all that it prints is this line, and it needs little memory. */
    @Test
    void theCommandPrintsNumbersOnly() throws Exception {
        Place from = Place.file(folder.resolve("from.sqlite"));
        from.save(BUILDS);
        String java = Path.of(System.getProperty("java.home"), "bin", "java").toString();

        Process command = new ProcessBuilder(java, "--enable-native-access=ALL-UNNAMED", "-Xmx64m", "-cp", System.getProperty("java.class.path"),
                CopyBuilds.class.getName(), from.name(), folder.resolve("to.sqlite").toString()).redirectErrorStream(true).start();
        String said = new String(command.getInputStream().readAllBytes(), StandardCharsets.UTF_8);

        assertThat(command.waitFor(1, TimeUnit.MINUTES)).isTrue();
        assertThat(new Copied(command.exitValue(), said)).isEqualTo(new Copied(0, line(2000, 2000, 2000, 0)));
    }

    @Test
    @EnabledIfEnvironmentVariable(named = POSTGRES_IS_HERE, matches = ".+")
    void whatTheOldSiteDoesNotShowIsLeftOutAndCounted() {
        Place from = Place.postgres();
        Place to = Place.file(folder.resolve("to.sqlite"));
        from.save(InventedBuilds.withoutNameOrTechnology());

        String said = "3 builds, 3 equal, %d added, 0 only on the other side, 1 without a name, 3 steps without a technology\n";
        assertThat(copy(from, to)).isEqualTo(new Copied(0, said.formatted(3)));
        assertThat(copy(from, to)).isEqualTo(new Copied(0, said.formatted(0)));
        assertThat(copy(to, from)).isEqualTo(new Copied(0, line(3, 3, 0, 0)));
        assertThat(inOrder(to)).isEqualTo(InventedBuilds.withoutNameOrTechnology().stream().map(InventedBuilds::asItGoesOver).toList());
    }

    /** Postgres would like to fill the gaps with the steps of the next builds, and then they are out of order. */
    @Test
    @EnabledIfEnvironmentVariable(named = POSTGRES_IS_HERE, matches = ".+")
    void theStepsKeepTheirOrderInATableWithManyGaps() {
        Place from = Place.file(folder.resolve("from.sqlite"));
        Place to = Place.postgres();
        to.save(InventedBuilds.builds(2000, 500));
        to.run("DELETE FROM {steps} WHERE build_id % 5 <> 0 OR {technology} = 'Rope'");
        to.run("VACUUM {steps}");
        from.save(InventedBuilds.builds(0, 500));
        List<String> before = to.everything();
        to.forbidChanges();

        assertThat(copy(from, to)).isEqualTo(new Copied(0, line(500, 500, 500, 500)));
        assertThat(to.shown()).containsAllEntriesOf(from.shown());
        assertThat(to.everything()).containsAll(before);
    }

    @Test
    @EnabledIfEnvironmentVariable(named = POSTGRES_IS_HERE, matches = ".+")
    void aWrongPasswordSaysNothingAboutTheConnection() {
        var settings = new HashMap<>(Place.postgres().settings());
        settings.put("DB_PASSWORD", "wrong");

        assertThat(run("neon", folder.resolve("to.sqlite").toString(), settings)).isEqualTo(new Copied(1, "Failed: PSQLException 28P01\n"));
    }

    private static String line(int builds, int equal, int added, int onlyThere) {
        return "%d builds, %d equal, %d added, %d only on the other side, 0 without a name, 0 steps without a technology\n"
                .formatted(builds, equal, added, onlyThere);
    }

    private static List<SavedBuild> inOrder(Place place) {
        return List.copyOf(place.shown().values());
    }

    private static Copied copy(Place from, Place to) {
        var settings = new HashMap<>(from.settings());
        settings.putAll(to.settings());
        return run(from.name(), to.name(), settings);
    }

    private static Copied run(String from, String to, Map<String, String> settings) {
        var said = new ByteArrayOutputStream();
        int code = CopyBuilds.run(List.of(from, to), settings, new PrintStream(said, true, StandardCharsets.UTF_8));
        return new Copied(code, said.toString(StandardCharsets.UTF_8));
    }
}
