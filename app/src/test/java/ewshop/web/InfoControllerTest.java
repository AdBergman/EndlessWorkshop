package ewshop.web;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.testing.SiteTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

@SiteTest
class InfoControllerTest {
    @Autowired MockMvcTester site;

    @Test
    void tellsTheGameVersionAndHowMuchOfTheDataIsMissing() {
        assertThat(site.get().uri("/api/game/info")).hasStatusOk().bodyJson().isStrictlyEqualTo("{\"gameVersion\": \"9.9.1\", \"leftOut\": 0}");
    }
}
