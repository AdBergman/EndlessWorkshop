package ewshop.web;

import static org.assertj.core.api.Assertions.assertThat;

import com.jayway.jsonpath.JsonPath;
import ewshop.testing.AnswerFile;
import ewshop.testing.SiteTest;
import java.io.IOException;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

@SiteTest
class StatusesControllerTest {
    @Autowired MockMvcTester site;

    @Test
    void aStatusSaysInFewWordsWhatItDoes() throws IOException {
        String json = site.get().uri("/api/game/statuses").exchange().getResponse().getContentAsString();

        assertThat(JsonPath.<Map<String, String>>read(json, "$")).containsOnly(
                Map.entry("Status_Dazzled", "+30% Critical, -20% Flames"), Map.entry("Status_Dazzled_2", "cannot move"),
                Map.entry("Status_Shaded", "-5% of its highest Health each Round"));
        AnswerFile.isUpToDate("statusWords", "StatusWords", json);
    }
}
