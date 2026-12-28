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
import org.junit.jupiter.api.io.TempDir;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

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
    void theNewestThirtyNightsStayAndEachHasWhatWasSavedUntilThen() throws IOException {
        for (int night = 0; night < 32; night++) {
            save("build " + night);
            backup.make(FIRST.plusDays(night));
        }

        assertThat(backups()).hasSize(30).startsWith("site-2026-12-17.sqlite").endsWith("site-2027-01-15.sqlite");
        assertThat(namesIn("site-2026-12-17.sqlite")).hasSize(3).endsWith("build 2");
        assertThat(namesIn("site-2027-01-15.sqlite")).hasSize(32).endsWith("build 31");
    }

    @Test
    void whatAReleasePutBesideThemStays() throws IOException {
        Files.createDirectories(folder.resolve("backups/before-0a1b2c3"));
        Files.writeString(folder.resolve("backups/before-0a1b2c3/site.sqlite"), "kept");
        Files.writeString(folder.resolve("backups/another.sqlite"), "kept");
        for (int night = 0; night < 32; night++) {
            backup.make(FIRST.plusDays(night));
        }

        assertThat(backups()).hasSize(32).contains("another.sqlite", "before-0a1b2c3");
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

        assertThat(backups()).containsExactly("site-2026-12-15.sqlite");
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
