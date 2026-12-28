package ewshop.build;

import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.flywaydb.core.Flyway;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.SingleConnectionDataSource;
import org.springframework.jdbc.support.JdbcTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/** A side of the copy as a test sees it: with SQL of its own, so that a mistake of the copy cannot hide. */
abstract class Place {
    /** As the copy knows it. */
    abstract String name();

    Map<String, String> settings() {
        return Map.of();
    }

    abstract JdbcTemplate database();

    /** {builds}, {steps} and {technology} are the names here. */
    abstract String inWordsOfThisPlace(String sql);

    /** Whoever changes or deletes something that stands there now fails from now on. */
    abstract void forbidChanges();

    abstract void refuseBuildsAfter(int count);

    abstract void refuseStep(String technology);

    abstract void allowEverything();

    /** What the copy says about a build that was refused here. */
    abstract String kindOfRefusal();

    /** Every row of both tables, with where it stands. */
    abstract List<String> everything();

    void run(String sql) {
        database().execute(inWordsOfThisPlace(sql));
    }

    void save(List<SavedBuild> builds) {
        var transaction = new TransactionTemplate(new JdbcTransactionManager(database().getDataSource()));
        transaction.executeWithoutResult(_ -> builds.forEach(this::save));
    }

    /** One row after the other, as the sites do it. */
    abstract void save(SavedBuild build);

    /** The builds as a visitor sees them. */
    abstract Map<UUID, SavedBuild> shown();

    static Place file(Path file) {
        return new SiteFile(file);
    }

    static Place postgres() {
        return new Postgres();
    }

    private static final class SiteFile extends Place {
        private final Path file;
        private final JdbcTemplate database;

        SiteFile(Path file) {
            this.file = file;
            var source = new SingleConnectionDataSource("jdbc:sqlite:" + file + "?journal_mode=WAL&foreign_keys=true&busy_timeout=5000", true);
            Flyway.configure().dataSource(source).locations("classpath:db/site").load().migrate();
            database = new JdbcTemplate(source);
        }

        @Override
        String name() {
            return file.toString();
        }

        @Override
        JdbcTemplate database() {
            return database;
        }

        @Override
        String inWordsOfThisPlace(String sql) {
            return sql.replace("{builds}", "tech_build").replace("{steps}", "tech_build_technology").replace("{technology}", "technology_key");
        }

        @Override
        void forbidChanges() {
            for (String table : List.of("tech_build", "tech_build_technology")) {
                for (String change : List.of("UPDATE", "DELETE")) {
                    database.execute("CREATE TRIGGER no_" + change + "_of_" + table + " BEFORE " + change + " ON " + table
                            + " BEGIN SELECT RAISE(ABORT, 'forbidden'); END");
                }
            }
        }

        @Override
        void refuseBuildsAfter(int count) {
            database.execute("CREATE TRIGGER refuse BEFORE INSERT ON tech_build WHEN (SELECT count(*) FROM tech_build) >= " + count
                    + " BEGIN SELECT RAISE(ABORT, 'refused'); END");
        }

        @Override
        void refuseStep(String technology) {
            database.execute("CREATE TRIGGER refuse BEFORE INSERT ON tech_build_technology WHEN NEW.technology_key = '" + technology
                    + "' BEGIN SELECT RAISE(ABORT, 'refused'); END");
        }

        @Override
        void allowEverything() {
            database.execute("DROP TRIGGER refuse");
        }

        @Override
        String kindOfRefusal() {
            return "SQLITE_CONSTRAINT_TRIGGER";
        }

        @Override
        List<String> everything() {
            var rows = new ArrayList<String>();
            database.queryForList("SELECT * FROM tech_build ORDER BY id").forEach(row -> rows.add(row.toString()));
            database.queryForList("SELECT * FROM tech_build_technology ORDER BY build_id, position").forEach(row -> rows.add(row.toString()));
            return rows;
        }

        @Override
        void save(SavedBuild build) {
            database.update("INSERT INTO tech_build (uuid, name, faction, created_at) VALUES (?, ?, ?, ?)", build.uuid().toString(), build.name(),
                    build.selectedFaction(), build.createdAt().toString());
            Long id = database.queryForObject("SELECT id FROM tech_build WHERE uuid = ?", Long.class, build.uuid().toString());
            for (int position = 0; position < build.techIds().size(); position++) {
                database.update("INSERT INTO tech_build_technology VALUES (?, ?, ?)", id, position, build.techIds().get(position));
            }
        }

        @Override
        Map<UUID, SavedBuild> shown() {
            var builds = new LinkedHashMap<UUID, SavedBuild>();
            var steps = new LinkedHashMap<Object, List<String>>();
            database.queryForList("SELECT * FROM tech_build_technology ORDER BY build_id, position").forEach(row ->
                    steps.computeIfAbsent(row.get("build_id"), _ -> new ArrayList<>()).add((String) row.get("technology_key")));
            database.queryForList("SELECT * FROM tech_build ORDER BY id").forEach(row -> {
                var link = UUID.fromString((String) row.get("uuid"));
                builds.put(link, new SavedBuild(link, (String) row.get("name"), (String) row.get("faction"),
                        steps.getOrDefault(row.get("id"), List.of()), LocalDateTime.parse((String) row.get("created_at"))));
            });
            return builds;
        }
    }

    /** The two tables as the old site's migrations left them, in the Postgres beside the tests on GitHub. Never another one: the address is fixed. */
    private static final class Postgres extends Place {
        private static final Map<String, String> SETTINGS = Map.of("DB_HOST", "localhost", "DB_PORT", "5432", "DB_NAME", "postgres",
                "DB_USER", "postgres", "DB_PASSWORD", "invented", "DB_SSLMODE", "disable", "DB_CHANNEL_BINDING", "disable");

        private final JdbcTemplate database = new JdbcTemplate(new SingleConnectionDataSource(
                "jdbc:postgresql://localhost:5432/postgres", "postgres", "invented", true));

        Postgres() {
            database.execute("""
                    DROP TABLE IF EXISTS shared_tech_build_techs, shared_tech_builds;
                    CREATE TABLE shared_tech_builds (
                        id         BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
                        created_at TIMESTAMP NOT NULL,
                        name       VARCHAR(255),
                        uuid       UUID NOT NULL UNIQUE,
                        faction    VARCHAR(255) NOT NULL);
                    CREATE TABLE shared_tech_build_techs (
                        build_id BIGINT NOT NULL,
                        tech_id  VARCHAR(255),
                        CONSTRAINT fk_shared_tech_build FOREIGN KEY (build_id) REFERENCES shared_tech_builds DEFERRABLE INITIALLY DEFERRED);
                    CREATE OR REPLACE FUNCTION forbid() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'forbidden'; END $$;
                    """);
        }

        @Override
        String name() {
            return "neon";
        }

        @Override
        Map<String, String> settings() {
            return SETTINGS;
        }

        @Override
        JdbcTemplate database() {
            return database;
        }

        @Override
        String inWordsOfThisPlace(String sql) {
            return sql.replace("{builds}", "shared_tech_builds").replace("{steps}", "shared_tech_build_techs").replace("{technology}", "tech_id");
        }

        @Override
        void forbidChanges() {
            Long last = database.queryForObject("SELECT coalesce(max(id), 0) FROM shared_tech_builds", Long.class);
            Map.of("shared_tech_builds", "id", "shared_tech_build_techs", "build_id").forEach((table, build) -> {
                database.execute("CREATE TRIGGER no_change BEFORE UPDATE OR DELETE ON " + table
                        + " FOR EACH ROW WHEN (OLD." + build + " <= " + last + ") EXECUTE FUNCTION forbid()");
                database.execute("CREATE TRIGGER no_truncate BEFORE TRUNCATE ON " + table + " FOR EACH STATEMENT EXECUTE FUNCTION forbid()");
            });
        }

        @Override
        void refuseBuildsAfter(int count) {
            refuse("shared_tech_builds", "(SELECT count(*) FROM shared_tech_builds) >= " + count);
        }

        @Override
        void refuseStep(String technology) {
            refuse("shared_tech_build_techs", "NEW.tech_id = '" + technology + "'");
        }

        private void refuse(String table, String when) {
            database.execute("CREATE OR REPLACE FUNCTION refuse() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF " + when
                    + " THEN RAISE EXCEPTION 'refused' USING ERRCODE = '23514'; END IF; RETURN NEW; END $$");
            database.execute("CREATE TRIGGER refuse BEFORE INSERT ON " + table + " FOR EACH ROW EXECUTE FUNCTION refuse()");
        }

        @Override
        void allowEverything() {
            database.execute("DROP FUNCTION refuse CASCADE");
        }

        @Override
        String kindOfRefusal() {
            return "PSQLException 23514";
        }

        @Override
        List<String> everything() {
            var rows = new ArrayList<String>();
            for (String table : List.of("shared_tech_builds", "shared_tech_build_techs")) {
                database.queryForList("SELECT CAST(ctid AS text) AS place, * FROM " + table + " ORDER BY ctid")
                        .forEach(row -> rows.add(row.toString()));
            }
            return rows;
        }

        @Override
        void save(SavedBuild build) {
            Long id = database.queryForObject("""
                    INSERT INTO shared_tech_builds (created_at, faction, name, uuid) VALUES (CAST(? AS timestamp), ?, ?, ?) RETURNING id
                    """, Long.class, build.createdAt().toString(), build.selectedFaction(), build.name(), build.uuid());
            database.batchUpdate("INSERT INTO shared_tech_build_techs (build_id, tech_id) VALUES (?, ?)", build.techIds(), 512, (row, technology) -> {
                row.setLong(1, id);
                row.setString(2, technology);
            });
        }

        /** The old site asks for no order. */
        @Override
        Map<UUID, SavedBuild> shown() {
            var builds = new LinkedHashMap<UUID, SavedBuild>();
            var steps = new LinkedHashMap<Object, List<String>>();
            database.queryForList("SELECT build_id, tech_id FROM shared_tech_build_techs").forEach(row ->
                    steps.computeIfAbsent(row.get("build_id"), _ -> new ArrayList<>()).add((String) row.get("tech_id")));
            database.queryForList("""
                    SELECT id, uuid, name, faction, CAST(created_at AS text) AS saved FROM shared_tech_builds ORDER BY id
                    """).forEach(row -> {
                var link = (UUID) row.get("uuid");
                builds.put(link, new SavedBuild(link, (String) row.get("name"), (String) row.get("faction"),
                        steps.getOrDefault(row.get("id"), List.of()), LocalDateTime.parse(((String) row.get("saved")).replace(' ', 'T'))));
            });
            return builds;
        }
    }
}
