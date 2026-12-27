package ewshop.build;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.jayway.jsonpath.JsonPath;
import ewshop.testing.SiteTest;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

@SiteTest
class BuildControllerTest {
    @Autowired MockMvcTester site;
    @Autowired SavedBuilds builds;
    @Autowired @Qualifier("site") JdbcClient database;

    @BeforeEach
    void noBuilds() {
        database.sql("DELETE FROM tech_build").update();
    }

    @Test
    void aSavedBuildOpensAgainWithItsTechnologiesInTheSameOrder() throws Exception {
        MvcTestResult saved = save("""
                {"name": " Rush ", "selectedFaction": "Faction_Test", "techIds": ["Tech_C", "Tech_A", " Tech_B ", "", "Tech_A"]}""");

        assertThat(saved).hasStatusOk();
        String uuid = JsonPath.read(saved.getResponse().getContentAsString(), "$.uuid");
        assertThat(site.get().uri("/api/builds/{uuid}", uuid)).hasStatusOk().bodyJson()
                .isStrictlyEqualTo(saved.getResponse().getContentAsString())
                .hasPathSatisfying("$.name", name -> name.assertThat().isEqualTo("Rush"))
                .hasPathSatisfying("$.selectedFaction", faction -> faction.assertThat().isEqualTo("Faction_Test"))
                .hasPathSatisfying("$.techIds", keys -> keys.assertThat().asArray().containsExactly("Tech_C", "Tech_A", "Tech_B", "Tech_A"));
    }

    @Test
    void anUnknownLinkIsNotFound() {
        assertThat(site.get().uri("/api/builds/{uuid}", UUID.randomUUID())).hasStatus(404).bodyJson()
                .extractingPath("$.detail").isEqualTo("There is no saved build with this link.");
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "{}",
            "{\"selectedFaction\": \" \", \"techIds\": []}",
            "{\"selectedFaction\": \"Faction_Test\"}",
            "{\"selectedFaction\": \"Faction_Test\", \"techIds\": [null]}",
            "not json"})
    void aBrokenBuildIsRefusedAndNotSaved(String body) {
        assertThat(save(body)).hasStatus(400).hasContentType(MediaType.APPLICATION_PROBLEM_JSON);
        assertThat(builds.countSince(LocalDate.EPOCH)).isZero();
    }

    @Test
    void textsAndListsHaveALimit() {
        String longText = "x".repeat(129);
        String tooMany = String.join(",", Collections.nCopies(513, "\"T\""));

        assertThat(save("{\"name\": \"" + longText + "\", \"selectedFaction\": \"F\", \"techIds\": []}")).hasStatus(400);
        assertThat(save("{\"selectedFaction\": \"F\", \"techIds\": [\"" + longText + "\"]}")).hasStatus(400);
        assertThat(save("{\"selectedFaction\": \"F\", \"techIds\": [" + tooMany + "]}")).hasStatus(400);
    }

    @Test
    void aFullDayRefusesMoreBuilds() {
        database.sql("""
                WITH RECURSIVE number(n) AS (SELECT 1 UNION ALL SELECT n + 1 FROM number WHERE n < 1000)
                INSERT INTO tech_build (uuid, name, faction, created_at) SELECT 'b' || n, '', 'F', '9999-01-01T00:00' FROM number
                """).update();

        assertThat(save("{\"selectedFaction\": \"F\", \"techIds\": []}")).hasStatus(429);
    }

    /** The old database's transaction manager would keep the first row. */
    @Test
    void aBuildThatFailsHalfwayLeavesNothingBehind() {
        var halfway = new SavedBuild(UUID.randomUUID(), "", "F", Arrays.asList("Tech_A", null), LocalDateTime.now());

        assertThatThrownBy(() -> builds.add(halfway)).isInstanceOf(DataIntegrityViolationException.class);
        assertThat(builds.countSince(LocalDate.EPOCH)).isZero();
    }

    @Test
    void theSameLinkIsNeverUsedTwice() {
        var build = new SavedBuild(UUID.randomUUID(), "", "F", List.of(), LocalDateTime.now());
        builds.add(build);

        assertThatThrownBy(() -> builds.add(build)).isInstanceOf(DataIntegrityViolationException.class);
    }

    private MvcTestResult save(String body) {
        return site.post().uri("/api/builds").contentType(MediaType.APPLICATION_JSON).content(body).exchange();
    }
}
