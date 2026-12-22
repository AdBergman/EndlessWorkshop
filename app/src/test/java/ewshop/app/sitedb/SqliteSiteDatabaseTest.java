package ewshop.app.sitedb;

import ewshop.app.Application;
import ewshop.facade.dto.importing.ImportSummaryDto;
import ewshop.facade.dto.importing.codex.CodexImportBatchDto;
import ewshop.facade.dto.importing.codex.CodexImportEntryDto;
import ewshop.facade.dto.importing.tech.TechImportBatchDto;
import ewshop.facade.dto.importing.tech.TechImportTechDto;
import ewshop.facade.dto.request.CreateSavedTechBuildRequest;
import ewshop.facade.dto.response.SavedTechBuildDto;
import ewshop.facade.dto.response.TechDto;
import ewshop.facade.dto.response.importing.DataFreshnessDto;
import ewshop.facade.interfaces.CodexFacade;
import ewshop.facade.interfaces.CodexImportAdminFacade;
import ewshop.facade.interfaces.ImportHistoryFacade;
import ewshop.facade.interfaces.SavedTechBuildFacade;
import ewshop.facade.interfaces.TechFacade;
import ewshop.facade.interfaces.TechImportAdminFacade;
import org.h2.tools.Server;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Boots the real application with the prod profile against a fresh site.sqlite file,
 * so the SQLite datasource, Flyway schema, UUID and timestamp mapping and the native
 * tech queries are exercised exactly as configured for the site server.
 */
@SpringBootTest(
        classes = Application.class,
        webEnvironment = SpringBootTest.WebEnvironment.MOCK
)
@ActiveProfiles("prod")
class SqliteSiteDatabaseTest {

    private static final Path SITE_DB = createSiteDbPath();

    // H2TcpConfig always opens port 9092; a mock keeps the two boot tests from clashing.
    @MockitoBean(name = "h2TcpServer")
    private Server h2TcpServer;

    @Autowired
    private SavedTechBuildFacade savedTechBuildFacade;

    @Autowired
    private TechImportAdminFacade techImportAdminFacade;

    @Autowired
    private TechFacade techFacade;

    @Autowired
    private CodexImportAdminFacade codexImportAdminFacade;

    @Autowired
    private CodexFacade codexFacade;

    @Autowired
    private ImportHistoryFacade importHistoryFacade;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @DynamicPropertySource
    static void siteDatabase(DynamicPropertyRegistry registry) {
        registry.add("EWSHOP_SITE_DB_PATH", () -> SITE_DB.toString().replace('\\', '/'));
        registry.add("SEO_OUTPUT_DIR", () -> SITE_DB.getParent().resolve("generated-seo").toString());
    }

    @Test
    void createsTheSchemaWithFlywayAndRunsWithTheConfiguredPragmas() {
        assertThat(SITE_DB).exists();
        assertThat(jdbcTemplate.queryForObject(
                "select version from flyway_schema_history where success = 1", String.class))
                .isEqualTo("1");
        assertThat(jdbcTemplate.queryForObject("pragma foreign_keys", Integer.class)).isEqualTo(1);
        assertThat(jdbcTemplate.queryForObject("pragma journal_mode", String.class)).isEqualToIgnoringCase("wal");
    }

    @Test
    void savesAndLoadsASavedBuildWithTechOrderUuidAndTimestampIntact() {
        LocalDateTime before = LocalDateTime.now().minusSeconds(1);

        SavedTechBuildDto created = savedTechBuildFacade.createSavedBuild(CreateSavedTechBuildRequest.builder()
                .name("SQLite roundtrip")
                .selectedFaction("Kin")
                .techIds(List.of("Technology_C", "Technology_A", "Technology_B"))
                .build());

        SavedTechBuildDto loaded = savedTechBuildFacade.getSavedBuildByUuid(created.uuid()).orElseThrow();

        assertThat(loaded.name()).isEqualTo("SQLite roundtrip");
        assertThat(loaded.selectedFaction()).isEqualTo(created.selectedFaction());
        assertThat(loaded.techIds()).containsExactly("Technology_C", "Technology_A", "Technology_B");
        assertThat(loaded.createdAt()).isAfter(before).isBefore(LocalDateTime.now().plusSeconds(1));

        Map<String, Object> stored = jdbcTemplate.queryForMap(
                "select typeof(uuid) as uuid_type, uuid, typeof(created_at) as created_type, created_at "
                        + "from shared_tech_builds where uuid = ?",
                created.uuid().toString());
        assertThat(stored.get("uuid_type")).isEqualTo("text");
        assertThat(stored.get("uuid")).isEqualTo(created.uuid().toString());
        assertThat(stored.get("created_type")).isEqualTo("text");
        assertThat((String) stored.get("created_at")).matches(PostgresToSqliteCopy.SQLITE_TIMESTAMP_PATTERN);
    }

    @Test
    void reimportsTechsThroughTheNativeRelationshipQueries() {
        importTechs(List.of(
                tech("Technology_A", List.of("Technology_B"), List.of()),
                tech("Technology_B", List.of(), List.of("Technology_A"))));
        assertThat(findTech("Technology_A").prereq()).isEqualTo("Technology_B");
        assertThat(findTech("Technology_B").excludes()).isEqualTo("Technology_A");

        importTechs(List.of(tech("Technology_A", List.of(), List.of())));

        assertThat(techFacade.getAllTechs()).extracting(TechDto::techKey).containsExactly("Technology_A");
        assertThat(findTech("Technology_A").prereq()).isNull();
    }

    @Test
    void importsCodexEntriesAndRecordsTheImportInHistory() {
        Instant startedAt = Instant.parse("2026-12-22T10:15:30.123Z");
        ImportSummaryDto summary = codexImportAdminFacade.importCodex(new CodexImportBatchDto(
                "Endless Legend 2",
                "0.80",
                "test",
                "2026-06-07T00:00:00Z",
                "sqlite_test",
                List.of(new CodexImportEntryDto(
                        "Sqlite_Entry",
                        "SQLite Entry",
                        "Testing",
                        "Note",
                        List.of("First line", "Second line"),
                        List.of()))));

        assertThat(codexFacade.getAllCodexEntries())
                .anySatisfy(entry -> assertThat(entry.entryKey()).isEqualTo("Sqlite_Entry"));

        importHistoryFacade.recordManualAdminImport(
                "sqlite_test.json", "sqlite_test", summary.importKind(), "Endless Legend 2", "0.80",
                "test", "2026-06-07T00:00:00Z", null, startedAt, summary);

        DataFreshnessDto freshness = importHistoryFacade.getLatestDataFreshness();
        assertThat(freshness.available()).isTrue();
        assertThat(freshness.gameVersion()).isEqualTo("0.80");
        // Instants are stored as UTC wall-clock text; the copy tool keeps the wall clock it reads.
        assertThat(jdbcTemplate.queryForObject(
                "select started_at_utc from import_runs order by id desc limit 1", String.class))
                .isEqualTo("2026-12-22 10:15:30.123");
    }

    private void importTechs(List<TechImportTechDto> techs) {
        techImportAdminFacade.importTechs(new TechImportBatchDto(
                "Endless Legend 2", "0.80", "0.1.0", "2026-06-07T00:00:00Z", "tech", techs));
    }

    private TechDto findTech(String techKey) {
        return techFacade.getAllTechs().stream()
                .filter(tech -> tech.techKey().equals(techKey))
                .findFirst()
                .orElseThrow();
    }

    private static TechImportTechDto tech(String techKey, List<String> prerequisites, List<String> exclusive) {
        return new TechImportTechDto(
                techKey, techKey, null, false, 1, "Discovery", prerequisites, exclusive, List.of(), List.of());
    }

    private static Path createSiteDbPath() {
        try {
            return Files.createTempDirectory("ewshop-site-db").resolve("site.sqlite");
        } catch (IOException ex) {
            throw new IllegalStateException("Could not create a temporary site database directory", ex);
        }
    }
}
