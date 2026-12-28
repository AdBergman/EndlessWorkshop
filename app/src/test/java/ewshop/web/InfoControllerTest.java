package ewshop.web;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.testing.AnswerFile;
import ewshop.testing.SiteTest;
import java.io.IOException;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

@SiteTest
class InfoControllerTest {
    @Autowired MockMvcTester site;

    @Test
    void tellsTheGameVersionAndHowMuchOfTheDataIsMissing() {
        assertThat(site.get().uri("/api/game/info")).hasStatusOk().bodyJson().isLenientlyEqualTo("{\"gameVersion\": \"9.9.1\", \"leftOut\": 0}");
    }

    @Test
    void aFactionSaysWhatItHasNoUseFor() {
        var factions = assertThat(site.get().uri("/api/game/info")).bodyJson();
        factions.extractingPath("$.majorFactions[?(@.key == 'Faction_Owl')].noUseFor[*]").isEqualTo(List.of("food"));
        factions.extractingPath("$.majorFactions[?(@.key == 'Faction_Reed')].noUseFor[*]").isEqualTo(List.of());
    }

    /** The whole answer, with the factions and Eras to choose from. */
    @Test
    void theFrontendHasThisAnswer() throws IOException {
        AnswerFile.isUpToDate("info", "InfoAnswer", site.get().uri("/api/game/info").exchange().getResponse().getContentAsString());
    }
}
