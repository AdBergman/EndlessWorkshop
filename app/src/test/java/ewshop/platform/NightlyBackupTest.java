package ewshop.platform;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.zaxxer.hikari.HikariDataSource;
import java.io.IOException;
import java.io.RandomAccessFile;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.stream.Stream;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

@ExtendWith(OutputCaptureExtension.class)
class NightlyBackupTest {
    private static final LocalDate FIRST = LocalDate.of(2026, 12, 15);

    @TempDir Path folder;
    private Path file;
    private HikariDataSource source;
    private JdbcClient site;
    private NightlyBackup backup;

    @BeforeEach
    void startTheSite() throws IOException {
        file = folder.resolve("site.sqlite");
        source = new SiteDatabase().siteDataSource(file);
        site = new SiteDatabase().siteJdbcClient(source);
        backup = new NightlyBackup(site, file);
    }

    @AfterEach
    void stopTheSite() {
        source.close();
    }

    @Test
    void theNewestThirtyNightsAndTheFirstOfTheMonthStayAndEachHasWhatWasSavedUntilThen() throws IOException {
        for (int night = 0; night < 32; night++) {
            save("build " + night);
            backup.make(FIRST.plusDays(night));
        }

        assertThat(backups()).hasSize(31).startsWith("site-2026-12-15-1-builds.sqlite", "site-2026-12-17-3-builds.sqlite")
                .endsWith("site-2027-01-15-32-builds.sqlite");
        assertThat(namesIn("site-2026-12-17-3-builds.sqlite")).hasSize(3).endsWith("build 2");
        assertThat(namesIn("site-2027-01-15-32-builds.sqlite")).hasSize(32).endsWith("build 31");
    }

    /** 35 empty nights later the only good copy is still there, and the empty ones do not pile up. */
    @Test
    void theCopyFromBeforeALossStays() throws IOException {
        backup.make(FIRST);
        saveMany(500);
        backup.make(FIRST.plusDays(1));
        site.sql("DELETE FROM tech_build").update();
        for (int night = 2; night < 37; night++) {
            backup.make(FIRST.plusDays(night));
        }

        assertThat(backups()).hasSize(32)
                .startsWith("site-2026-12-15-0-builds.sqlite", "site-2026-12-16-500-builds.sqlite", "site-2026-12-22-0-builds.sqlite");
        assertThat(namesIn("site-2026-12-16-500-builds.sqlite")).hasSize(500);

        saveMany(500);
        backup.make(FIRST.plusDays(37));
        assertThat(backups()).hasSize(31).startsWith("site-2026-12-15-0-builds.sqlite", "site-2026-12-23-0-builds.sqlite");
    }

    /** Visitors saved as many new builds as were lost, so the number says nothing any more. */
    @Test
    void theFirstCopyOfEachMonthStaysForAYear() throws IOException {
        for (int night = 0; night < 500; night++) {
            backup.make(FIRST.plusDays(night));
        }

        assertThat(backups()).hasSize(41).startsWith("site-2027-05-01-0-builds.sqlite", "site-2027-06-01-0-builds.sqlite")
                .endsWith("site-2028-04-27-0-builds.sqlite");
    }

    @Test
    void aSecondCopyOnOneDayDoesNotReplaceOneWithMoreBuilds() throws IOException {
        saveMany(500);
        backup.make(FIRST);
        site.sql("DELETE FROM tech_build WHERE id > 1").update();
        backup.make(FIRST);

        assertThat(backups()).containsExactly("site-2026-12-15-1-builds.sqlite", "site-2026-12-15-500-builds.sqlite");
    }

    @Test
    void eachNightIsOneLineInTheLogAndAWarningWhenThereWereMoreBuilds(CapturedOutput log) throws IOException {
        saveMany(500);
        backup.make(FIRST);
        site.sql("DELETE FROM tech_build WHERE id > 499").update();
        backup.make(FIRST.plusDays(1));
        backup.make(FIRST.plusDays(2));

        List<String> lines = log.getOut().lines().filter(line -> line.contains("Backup: ")).toList();
        assertThat(lines).hasSize(3);
        assertThat(lines.get(0)).contains("INFO").endsWith("Backup: site-2026-12-15-500-builds.sqlite");
        assertThat(lines.subList(1, 3)).allSatisfy(line ->
                assertThat(line).contains("WARN", "-499-builds").endsWith("site-2026-12-15-500-builds.sqlite"));
    }

    @Test
    void whatAReleasePutBesideThemStays() throws IOException {
        Files.createDirectories(folder.resolve("backups/before-0a1b2c3"));
        Files.writeString(folder.resolve("backups/before-0a1b2c3/site.sqlite"), "kept");
        Files.writeString(folder.resolve("backups/another.sqlite"), "kept");
        Files.writeString(folder.resolve("backups/site-2026-12-01.sqlite"), "kept");
        for (int night = 0; night < 32; night++) {
            backup.make(FIRST.plusDays(night));
        }

        assertThat(backups()).hasSize(34).contains("another.sqlite", "before-0a1b2c3", "site-2026-12-01.sqlite");
        assertThat(folder.resolve("backups/before-0a1b2c3/site.sqlite")).hasContent("kept");
    }

    @Test
    void aBuildThatIsSavedAtTheSameMomentIsNotRefused() throws IOException {
        saveMany(20_000);
        var saving = CompletableFuture.runAsync(() -> {
            for (int build = 0; build < 200; build++) {
                save("meanwhile " + build);
            }
        });
        for (int night = 0; night < 5; night++) {
            backup.make(FIRST.plusDays(night));
        }
        saving.join();

        assertThat(namesIn(file)).hasSize(20_200);
    }

    /** As on a full disk, the copy breaks off in the middle: here because a part of the file cannot be read. */
    @Test
    void aNightThatBreaksOffLeavesNoHalfFileAndTheOlderOnesStay() throws IOException {
        for (int night = 0; night < 30; night++) {
            backup.make(FIRST.plusDays(night));
        }
        List<String> before = backups();
        damageTheSteps();

        assertThatThrownBy(() -> backup.make(FIRST.plusDays(30))).isInstanceOf(DataAccessException.class);

        assertThat(backups()).isEqualTo(before);
        save("afterwards");
        assertThat(site.sql("SELECT count(*) FROM tech_build WHERE name = 'afterwards'").query(Integer.class).single()).isEqualTo(1);
    }

    /** The computer was switched off during a night. */
    @Test
    void aHalfFileOfAnEarlierNightIsNoHindrance() throws IOException {
        Files.createDirectories(folder.resolve("backups"));
        Files.writeString(folder.resolve("backups/site.partial"), "half");

        backup.make(FIRST);

        assertThat(backups()).containsExactly("site-2026-12-15-0-builds.sqlite");
    }

    /** The connection that made it does not notice this row, and the copy has it too. */
    @Test
    void aDamagedCopyIsNoticedAndNotKept() throws IOException {
        site.sql("CREATE TABLE extra (value INTEGER CHECK (value > 0))").update();
        site.sql("PRAGMA ignore_check_constraints = true").update();
        site.sql("INSERT INTO extra VALUES (0)").update();

        assertThatThrownBy(() -> backup.make(FIRST)).hasMessageContaining("damaged");

        assertThat(backups()).isEmpty();
    }

    private void save(String name) {
        site.sql("INSERT INTO tech_build (uuid, name, faction, created_at) VALUES (lower(hex(randomblob(16))), :name, 'Millers', '2026-12-15T12:00')")
                .param("name", name).update();
    }

    private void saveMany(int count) {
        site.sql("""
                WITH RECURSIVE number (value) AS (SELECT 1 UNION ALL SELECT value + 1 FROM number WHERE value < :count)
                INSERT INTO tech_build (uuid, name, faction, created_at)
                SELECT lower(hex(randomblob(16))), 'build ' || value, 'Millers', '2026-12-15T12:00' FROM number
                """).param("count", count).update();
    }

    /** They are nearly the whole file, so its middle is among them. The table of the builds stays whole. */
    private void damageTheSteps() throws IOException {
        save("long");
        site.sql("""
                WITH RECURSIVE number (value) AS (SELECT 1 UNION ALL SELECT value + 1 FROM number WHERE value < 50000)
                INSERT INTO tech_build_technology (build_id, position, technology_key)
                SELECT (SELECT max(id) FROM tech_build), value, 'Tech_' || value FROM number
                """).update();
        site.sql("PRAGMA wal_checkpoint(TRUNCATE)").query().listOfRows();
        try (var bytes = new RandomAccessFile(file.toFile(), "rw")) {
            bytes.seek(bytes.length() / 2 / 4096 * 4096);
            bytes.write(new byte[8 * 4096]);
        }
        source.getHikariPoolMXBean().softEvictConnections();
    }

    private List<String> backups() throws IOException {
        try (Stream<Path> files = Files.list(folder.resolve("backups"))) {
            return files.map(found -> found.getFileName().toString()).sorted().toList();
        }
    }

    private List<String> namesIn(String night) {
        return namesIn(folder.resolve("backups").resolve(night));
    }

    private static List<String> namesIn(Path database) {
        return JdbcClient.create(new DriverManagerDataSource("jdbc:sqlite:" + database)).sql("SELECT name FROM tech_build ORDER BY id")
                .query(String.class).list();
    }
}
