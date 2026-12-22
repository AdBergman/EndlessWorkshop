package ewshop.app.sitedb;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;
import java.util.TimeZone;

import static ewshop.app.sitedb.SiteDatabaseCopyFixture.FIRST_BUILD;
import static ewshop.app.sitedb.SiteDatabaseCopyFixture.FIRST_TECHS;
import static ewshop.app.sitedb.SiteDatabaseCopyFixture.SECOND_BUILD;
import static ewshop.app.sitedb.SiteDatabaseCopyFixture.SECOND_TECHS;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PostgresToSqliteCopyTest {

    @TempDir
    Path tempDir;

    @Test
    void copiesEveryTableAndColumnOfTheMigratedSourceWithNothingLeftOut() throws Exception {
        Path target = tempDir.resolve("data/site.sqlite");

        PostgresToSqliteCopy.CopyReport report;
        try (Connection source = SiteDatabaseCopyFixture.openSource()) {
            report = PostgresToSqliteCopy.copy(source, target);

            assertThat(report.warnings())
                    .as("the SQLite site schema matches the Flyway-migrated source table for table, column for column")
                    .isEmpty();
            try (Connection sqlite = DriverManager.getConnection("jdbc:sqlite:" + target)) {
                for (String table : report.copiedRows().keySet()) {
                    assertThat(SiteDatabaseCopyFixture.count(sqlite, table)).as(table)
                            .isEqualTo(SiteDatabaseCopyFixture.count(source, table));
                }
            }
        }

        assertThat(report.copiedRows()).containsKeys("shared_tech_builds", "shared_tech_build_techs", "tech");
        assertThat(report.rowsFor("tech")).isPositive();
        assertThat(report.rowsFor("shared_tech_builds")).isGreaterThanOrEqualTo(2);
        assertThat(target).exists();
        assertThat(tempDir.resolve("data/site.sqlite.partial")).doesNotExist();
    }

    @Test
    void keepsTechOrderUuidsAndWallClockTimestampsWhateverTheCopyMachineTimeZone() throws Exception {
        Path target = tempDir.resolve("site.sqlite");
        TimeZone original = TimeZone.getDefault();
        try (Connection source = SiteDatabaseCopyFixture.openSource()) {
            TimeZone.setDefault(TimeZone.getTimeZone("America/New_York"));
            PostgresToSqliteCopy.copy(source, target);
        } finally {
            TimeZone.setDefault(original);
        }

        try (Connection sqlite = DriverManager.getConnection("jdbc:sqlite:" + target);
             Statement statement = sqlite.createStatement()) {
            assertThat(techIds(statement, FIRST_BUILD.toString())).containsExactlyElementsOf(FIRST_TECHS);
            assertThat(techIds(statement, SECOND_BUILD.toString())).containsExactlyElementsOf(SECOND_TECHS);
            try (ResultSet build = statement.executeQuery(
                    "SELECT created_at, name, faction FROM shared_tech_builds WHERE uuid = '" + FIRST_BUILD + "'")) {
                assertThat(build.next()).isTrue();
                assertThat(build.getString("created_at")).isEqualTo("2026-03-28 14:30:15.123");
                assertThat(build.getString("name")).isEqualTo("First build");
                assertThat(build.getString("faction")).isEqualTo("Kin");
            }
            try (ResultSet foreignKeys = statement.executeQuery("PRAGMA foreign_key_check")) {
                assertThat(foreignKeys.next()).isFalse();
            }
        }
    }

    @Test
    void refusesToOverwriteAnExistingTarget() throws Exception {
        Path target = tempDir.resolve("site.sqlite");
        Files.writeString(target, "existing");

        try (Connection source = SiteDatabaseCopyFixture.openSource()) {
            assertThatThrownBy(() -> PostgresToSqliteCopy.copy(source, target))
                    .isInstanceOf(IllegalStateException.class)
                    .hasMessageContaining("refusing to overwrite");
        }
        assertThat(Files.readString(target)).isEqualTo("existing");
    }

    private static List<String> techIds(Statement statement, String uuid) throws Exception {
        List<String> techIds = new ArrayList<>();
        // No ORDER BY: this is how Hibernate reads the element collection back.
        try (ResultSet resultSet = statement.executeQuery(
                "SELECT tech_id FROM shared_tech_build_techs "
                        + "WHERE build_id = (SELECT id FROM shared_tech_builds WHERE uuid = '" + uuid + "')")) {
            while (resultSet.next()) {
                techIds.add(resultSet.getString(1));
            }
        }
        return techIds;
    }
}
