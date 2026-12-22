package ewshop.app.sitedb;

import ewshop.app.Application;
import ewshop.facade.dto.response.SavedTechBuildDto;
import ewshop.facade.interfaces.SavedTechBuildFacade;
import ewshop.facade.interfaces.TechFacade;
import org.h2.tools.Server;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;

import static ewshop.app.sitedb.SiteDatabaseCopyFixture.FIRST_BUILD;
import static ewshop.app.sitedb.SiteDatabaseCopyFixture.FIRST_TECHS;
import static ewshop.app.sitedb.SiteDatabaseCopyFixture.SECOND_BUILD;
import static ewshop.app.sitedb.SiteDatabaseCopyFixture.SECOND_TECHS;
import static org.assertj.core.api.Assertions.assertThat;

/**
 * The cutover path end to end: copy the fixture database into site.sqlite, then boot the real
 * application with the prod profile on that file and read the saved builds back through JPA.
 */
@SpringBootTest(classes = Application.class, webEnvironment = SpringBootTest.WebEnvironment.MOCK)
@ActiveProfiles("prod")
class CopiedSiteDatabaseBootTest {

    private static long sourceTechCount;

    // H2TcpConfig always opens port 9092; a mock keeps the two boot tests from clashing.
    @MockitoBean(name = "h2TcpServer")
    private Server h2TcpServer;

    @Autowired
    private SavedTechBuildFacade savedTechBuildFacade;

    @Autowired
    private TechFacade techFacade;

    @DynamicPropertySource
    static void copiedSiteDatabase(DynamicPropertyRegistry registry) throws Exception {
        Path directory = Files.createTempDirectory("ewshop-copied-site-db");
        Path target = directory.resolve("site.sqlite");
        try (Connection source = SiteDatabaseCopyFixture.openSource()) {
            PostgresToSqliteCopy.copy(source, target);
            sourceTechCount = SiteDatabaseCopyFixture.count(source, "tech");
        }
        registry.add("EWSHOP_SITE_DB_PATH", () -> target.toString().replace('\\', '/'));
        registry.add("SEO_OUTPUT_DIR", () -> directory.resolve("generated-seo").toString());
    }

    @Test
    void servesCopiedSavedBuildsWithTheirTechOrderAndCreationTime() {
        SavedTechBuildDto first = savedTechBuildFacade.getSavedBuildByUuid(FIRST_BUILD).orElseThrow();
        SavedTechBuildDto second = savedTechBuildFacade.getSavedBuildByUuid(SECOND_BUILD).orElseThrow();

        assertThat(first.name()).isEqualTo("First build");
        assertThat(first.techIds()).containsExactlyElementsOf(FIRST_TECHS);
        assertThat(first.createdAt()).isEqualTo(SiteDatabaseCopyFixture.FIRST_CREATED.withNano(123_000_000));
        assertThat(second.techIds()).containsExactlyElementsOf(SECOND_TECHS);
        assertThat(second.createdAt()).isEqualTo(SiteDatabaseCopyFixture.SECOND_CREATED);
    }

    @Test
    void servesCopiedGameData() {
        assertThat(techFacade.getAllTechs()).isNotEmpty();
        assertThat(sourceTechCount).isPositive();
    }
}
