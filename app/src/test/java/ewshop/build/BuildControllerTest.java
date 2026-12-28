package ewshop.build;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.jayway.jsonpath.JsonPath;
import ewshop.testing.AnswerFile;
import ewshop.testing.SiteTest;
import java.io.IOException;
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
                .hasPathSatisfying("$.name", name -> name.assertThat().isEqualTo("Rush"))
                .hasPathSatisfying("$.selectedFaction", faction -> faction.assertThat().isEqualTo("Faction_Test"))
                .hasPathSatisfying("$.technologies[*].stored", keys -> keys.assertThat().asArray().containsExactly("Tech_C", "Tech_A", "Tech_B", "Tech_A"));
    }

    /** An older page can still be open in a browser. */
    @Test
    void aFieldThatTheSiteDoesNotKnowIsNoError() {
        assertThat(save("""
                {"selectedFaction": "Faction_Test", "techIds": ["Tech_A"], "lampOil": 1}""")).hasStatusOk();
    }

    /** Of the five steps, one is another faction's, and two are gone from the game. */
    @Test
    void anOldBuildIsAnsweredWithTheTechnologiesOfToday() throws IOException {
        var stored = List.of("Tech_Lens", "rope", "Endless Wick", "Necrophage_Technology_09_v2", "Candle Making");
        builds.add(new SavedBuild(UUID.fromString("5a1f0c1e-0000-4000-8000-000000000001"), "Bright", "lantern", stored, LocalDateTime.of(2025, 11, 3, 20, 15)));

        String json = site.get().uri("/api/builds/5a1f0c1e-0000-4000-8000-000000000001").exchange().getResponse().getContentAsString();

        assertThat(JsonPath.<String>read(json, "$.faction.name")).isEqualTo("Lantern Guild");
        assertThat(JsonPath.<List<String>>read(json, "$.technologies[*].stored")).isEqualTo(stored);
        assertThat(JsonPath.<List<String>>read(json, "$.technologies[*].technology.key")).containsExactly("Tech_Lens", "Tech_Rope", "Tech_Wick");
        assertThat(JsonPath.<List<String>>read(json, "$.technologies[3:].oldName")).containsExactly("Keystones");
        AnswerFile.isUpToDate("build", "BuildAnswer", "technologyTypes", json);
    }

    @Test
    void aBuildOfAFactionThatTheGameDoesNotHaveStillOpens() {
        var build = new SavedBuild(UUID.randomUUID(), "", "Millers", List.of("Tech_Lens"), LocalDateTime.now());
        builds.add(build);

        assertThat(site.get().uri("/api/builds/{uuid}", build.uuid())).hasStatusOk().bodyJson()
                .doesNotHavePath("$.faction").extractingPath("$.technologies[0].technology.name").isEqualTo("Ground Lens");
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
            "{\"selectedFaction\": \"Faction_Test\", \"techIds\": [\"Tech\\u0000\"]}",
            "{\"selectedFaction\": \"Faction_Test\", \"techIds\": [], \"name\": \"a\\u0000b\"}",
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
