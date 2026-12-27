package ewshop.platform;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.testing.SiteTest;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

@SiteTest
class AnswerFormatTest {
    @Autowired MockMvcTester site;

    @ParameterizedTest
    @ValueSource(strings = {"application/yaml", "application/xml", "text/html", "not a format"})
    void theNewAnswersAreJsonWhateverIsAskedFor(String format) {
        assertThat(site.get().uri("/api/game/units").header("Accept", format)).hasStatusOk().hasContentTypeCompatibleWith(MediaType.APPLICATION_JSON);
        assertThat(site.get().uri("/api/builds/00000000-0000-0000-0000-000000000000").header("Accept", format)).hasStatus(404)
                .hasContentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON);
    }

    @Test
    void theOldAnswersStillLookAtWhatIsAskedFor() {
        assertThat(site.get().uri("/api/units").header("Accept", "application/yaml")).hasStatusOk()
                .hasContentTypeCompatibleWith(MediaType.APPLICATION_YAML);
    }

    @Test
    void nobodyIsToldHowTheSiteWasBuilt() {
        assertThat(site.get().uri("/actuator/info")).hasStatusOk().bodyJson().isStrictlyEqualTo("{}");
    }
}
