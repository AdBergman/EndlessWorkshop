package ewshop.build;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Consumer;
import org.flywaydb.core.Flyway;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.SingleConnectionDataSource;
import org.springframework.jdbc.support.JdbcTransactionManager;
import org.springframework.transaction.TransactionException;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

/** For {@link CopyBuilds}: one of the two places where builds are kept, a site.sqlite or the old site's Postgres at Neon. */
final class Side implements AutoCloseable {
    static final String NEON = "neon";
    /** As the old site's container has them. */
    static final List<String> SETTINGS = List.of("DB_HOST", "DB_PORT", "DB_NAME", "DB_USER", "DB_PASSWORD");

    private static final String ALL_IN_FILE = """
            SELECT build.uuid, build.name, build.faction, build.created_at, step.build_id IS NOT NULL AS is_step, step.technology_key AS technology
            FROM tech_build build LEFT JOIN tech_build_technology step ON step.build_id = build.id
            ORDER BY build.id, step.position
            """;

    /** The table has no column for the order of the steps. The old site shows them as they stand in it, and so a visitor knows them that way. */
    private static final String ALL_IN_NEON = """
            SELECT build.uuid, build.name, build.faction, to_char(build.created_at, 'YYYY-MM-DD"T"HH24:MI:SS.US') AS created_at,
                step.build_id IS NOT NULL AS is_step, step.tech_id AS technology
            FROM shared_tech_builds build LEFT JOIN shared_tech_build_techs step ON step.build_id = build.id
            ORDER BY build.id, step.ctid
            """;

    /**
     * Each step must stand behind the one before it. Postgres puts a row into a gap further up when it fits there. Then it fills that gap until
     * all steps stand, the step is written again, and what fills gaps is taken away at the end. Rows of other builds are never touched.
     */
    private static final String STEPS_INTO_NEON = """
            DO $$
            DECLARE
                build      bigint DEFAULT current_setting('copy.build');
                technology text;
                place      tid;
                last_place tid DEFAULT '(0,0)';
                in_gaps    tid[] DEFAULT '{}';
            BEGIN
                FOR technology IN
                    SELECT step.key FROM json_array_elements_text(CAST(current_setting('copy.technologies') AS json)) WITH ORDINALITY step (key, number)
                    ORDER BY step.number
                LOOP
                    LOOP
                        INSERT INTO shared_tech_build_techs (build_id, tech_id) VALUES (build, technology) RETURNING ctid INTO place;
                        EXIT WHEN place > last_place;
                        in_gaps := in_gaps || place;
                    END LOOP;
                    last_place := place;
                END LOOP;
                DELETE FROM shared_tech_build_techs WHERE ctid = ANY (in_gaps) AND build_id = build;
            END $$
            """;

    private static final int ROWS_AT_ONCE = 1000;
    private static final ObjectMapper JSON = JsonMapper.shared();

    /**
     * Everything that one side has.
     *
     * @param withoutName       their name is empty here, as the site's own table wants it
     * @param withoutTechnology steps that are left out, as the old site does
     */
    record Builds(Map<UUID, SavedBuild> byLink, int withoutName, int withoutTechnology) {}

    private final SingleConnectionDataSource source;
    private final JdbcClient database;
    private final String all;
    private final Consumer<SavedBuild> adding;

    private Side(SingleConnectionDataSource source, boolean isNeon) {
        this.source = source;
        var template = new JdbcTemplate(source);
        template.setFetchSize(ROWS_AT_ONCE);
        database = JdbcClient.create(template);
        all = isNeon ? ALL_IN_NEON : ALL_IN_FILE;
        adding = isNeon ? this::addToNeon : new SavedBuilds(database, JSON)::add;
    }

    /** A file that is not there is not made, and one that is there cannot be changed. */
    static Side toRead(String place, Map<String, String> settings) {
        return place.equals(NEON) ? neon(settings)
                : new Side(new SingleConnectionDataSource("jdbc:sqlite:file:" + place + "?open_mode=1", true), false);
    }

    static Side toFill(String place, Map<String, String> settings) {
        if (place.equals(NEON)) {
            return neon(settings);
        }
        var file = new SingleConnectionDataSource("jdbc:sqlite:" + place + "?journal_mode=WAL&foreign_keys=true&busy_timeout=5000"
                + "&jdbc.get_generated_keys=false", true);
        Flyway.configure().dataSource(file).locations("classpath:db/site").load().migrate();
        return new Side(file, false);
    }

    private static Side neon(Map<String, String> settings) {
        String url = "jdbc:postgresql://%s:%s/%s?sslmode=%s&channelBinding=%s&connectTimeout=60&socketTimeout=60".formatted(
                settings.get("DB_HOST"), settings.get("DB_PORT"), settings.get("DB_NAME"),
                settings.getOrDefault("DB_SSLMODE", "require"), settings.getOrDefault("DB_CHANNEL_BINDING", "require"));
        return new Side(new SingleConnectionDataSource(url, settings.get("DB_USER"), settings.get("DB_PASSWORD"), true), true);
    }

    Builds read() {
        var found = new Reading();
        var transaction = new TransactionTemplate(new JdbcTransactionManager(source));
        transaction.setReadOnly(true);
        transaction.executeWithoutResult(_ -> database.sql(all).query(found::row));
        return new Builds(found.builds, found.withoutName, found.withoutTechnology);
    }

    /** @return false when the build cannot stand here. Nothing of it stays, the others go on, and the comparison misses it */
    boolean add(SavedBuild build) {
        try {
            new TransactionTemplate(new JdbcTransactionManager(source)).executeWithoutResult(_ -> adding.accept(build));
            return true;
        } catch (DataAccessException | TransactionException _) {
            // The number at the end says it. The message could hold a link or a name.
            return false;
        }
    }

    private void addToNeon(SavedBuild build) {
        long id = database.sql("""
                        INSERT INTO shared_tech_builds (uuid, name, faction, created_at)
                        VALUES (CAST(:uuid AS uuid), :name, :faction, CAST(:createdAt AS timestamp)) RETURNING id
                        """)
                .param("uuid", build.uuid().toString())
                .param("name", build.name())
                .param("faction", build.selectedFaction())
                .param("createdAt", build.createdAt().toString())
                .query(Long.class).single();
        database.sql("SELECT set_config('copy.build', :id, true), set_config('copy.technologies', :technologies, true)")
                .param("id", Long.toString(id))
                .param("technologies", JSON.writeValueAsString(build.techIds()))
                .query().singleRow();
        database.sql(STEPS_INTO_NEON).update();
    }

    @Override
    public void close() {
        source.close();
    }

    /** Puts the rows together: one for each step, and one for a build without any. */
    private static final class Reading {
        private final Map<UUID, SavedBuild> builds = new LinkedHashMap<>();
        private int withoutName;
        private int withoutTechnology;

        void row(ResultSet row) throws SQLException {
            var link = UUID.fromString(row.getString("uuid"));
            SavedBuild build = builds.get(link);
            if (build == null) {
                String name = row.getString("name");
                withoutName += name == null ? 1 : 0;
                build = new SavedBuild(link, name == null ? "" : name, row.getString("faction"), new ArrayList<>(),
                        LocalDateTime.parse(row.getString("created_at")));
                builds.put(link, build);
            }
            String technology = row.getString("technology");
            if (technology != null) {
                build.techIds().add(technology);
            } else if (row.getBoolean("is_step")) {
                withoutTechnology++;
            }
        }
    }
}
