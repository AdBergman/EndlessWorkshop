package ewshop.build;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

/** The visitors' builds in site.sqlite. */
@Repository
class SavedBuilds {
    private final JdbcClient site;
    private final ObjectMapper json;

    SavedBuilds(@Qualifier("site") JdbcClient site, ObjectMapper json) {
        this.site = site;
        this.json = json;
    }

    @Transactional("siteTransactions")
    public void add(SavedBuild build) {
        long id = site.sql("""
                        INSERT INTO tech_build (uuid, name, faction, created_at)
                        VALUES (:uuid, :name, :faction, :createdAt) RETURNING id
                        """)
                .param("uuid", build.uuid().toString())
                .param("name", build.name())
                .param("faction", build.selectedFaction())
                .param("createdAt", build.createdAt().toString())
                .query(Long.class).single();
        site.sql("""
                        INSERT INTO tech_build_technology (build_id, position, technology_key)
                        SELECT :id, key, value FROM json_each(:technologies)
                        """)
                .param("id", id)
                .param("technologies", json.writeValueAsString(build.techIds()))
                .update();
    }

    @Transactional("siteTransactions")
    public Optional<SavedBuild> find(UUID uuid) {
        var technologies = site.sql("""
                        SELECT t.technology_key FROM tech_build b JOIN tech_build_technology t ON t.build_id = b.id
                        WHERE b.uuid = :uuid ORDER BY t.position
                        """)
                .param("uuid", uuid.toString())
                .query(String.class).list();
        return site.sql("SELECT name, faction, created_at FROM tech_build WHERE uuid = :uuid")
                .param("uuid", uuid.toString())
                .query((row, number) -> new SavedBuild(uuid, row.getString("name"), row.getString("faction"), technologies,
                        LocalDateTime.parse(row.getString("created_at"))))
                .optional();
    }

    int countSince(LocalDate day) {
        return site.sql("SELECT count(*) FROM tech_build WHERE created_at >= :day")
                .param("day", day.toString())
                .query(Integer.class).single();
    }
}
