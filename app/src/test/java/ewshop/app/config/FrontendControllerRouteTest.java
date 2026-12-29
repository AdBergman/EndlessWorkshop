package ewshop.app.config;

import ewshop.platform.SiteFiles;
import ewshop.platform.SiteVersion;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.SpringBootConfiguration;
import org.springframework.boot.autoconfigure.EnableAutoConfiguration;
import org.springframework.boot.flyway.autoconfigure.FlywayAutoConfiguration;
import org.springframework.boot.jdbc.autoconfigure.DataSourceAutoConfiguration;
import org.springframework.boot.hibernate.autoconfigure.HibernateJpaAutoConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.forwardedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(
        classes = FrontendControllerRouteTest.TestApplication.class,
        webEnvironment = SpringBootTest.WebEnvironment.MOCK
)
@AutoConfigureMockMvc
class FrontendControllerRouteTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void preservesExistingSpaEntryRoutes() throws Exception {
        mockMvc.perform(get("/tech").queryParam("share", "demo-build"))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/tech.html"));

        mockMvc.perform(get("/tech").queryParam("faction", "kin").queryParam("tech", "stonework"))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/tech.html"));

        mockMvc.perform(get("/units").queryParam("faction", "kin").queryParam("unitKey", "Unit_Sentinel"))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/units.html"));

        for (String address : List.of("/factions", "/factions/Faction_Mukag", "/factions/Faction_Mukag/")) {
            mockMvc.perform(get(address)).andExpect(status().isOk()).andExpect(forwardedUrl("/factions.html"));
        }
        mockMvc.perform(get("/factions/Faction_Mukag/more")).andExpect(status().isNotFound());

        mockMvc.perform(get("/heroes").queryParam("open", "Hero_A"))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/heroes.html"));

        mockMvc.perform(get("/cities").queryParam("open", "District_Works"))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/cities.html"));

        mockMvc.perform(get("/codex").queryParam("entry", "Ability_Blossom"))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/codex.html"));

        mockMvc.perform(get("/codex/Ability_Blossom"))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/quests").queryParam("quest", "Quest_A"))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/quests.html"));

        mockMvc.perform(get("/quests/Quest_A").queryParam("mode", "lore"))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/quests.html"));

        mockMvc.perform(get("/quests/FactionQuest_KinOfSheredyn_Chapter02_Step01/"))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/quests.html"));

        mockMvc.perform(get("/quests/FactionQuest_KinOfSheredyn_Chapter02_Step01/Branch_Pious/step-2")
                        .queryParam("mode", "strategy"))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/quests.html"));

        mockMvc.perform(get("/mods"))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/mods.html"));

        mockMvc.perform(get("/summary"))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/summary.html"));

        mockMvc.perform(get("/info"))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/info.html"));

        mockMvc.perform(get("/admin/import"))
                .andExpect(status().isNotFound());
    }

    @Test
    void redirectsTheShortAddressesOfTheEncyclopedia() throws Exception {
        mockMvc.perform(get("/tech/workshop"))
                .andExpect(status().isMovedPermanently())
                .andExpect(header().string("Location", "/encyclopedia/tech/workshop"));

        mockMvc.perform(get("/tech/workshop/"))
                .andExpect(status().isMovedPermanently())
                .andExpect(header().string("Location", "/encyclopedia/tech/workshop"));

        mockMvc.perform(get("/units/sentinel"))
                .andExpect(status().isMovedPermanently())
                .andExpect(header().string("Location", "/encyclopedia/units/sentinel"));

        mockMvc.perform(get("/heroes/hero-name"))
                .andExpect(status().isMovedPermanently())
                .andExpect(header().string("Location", "/encyclopedia/heroes/hero-name"));

        mockMvc.perform(get("/abilities/ability-name"))
                .andExpect(status().isMovedPermanently())
                .andExpect(header().string("Location", "/encyclopedia/abilities/ability-name"));

        mockMvc.perform(get("/encyclopedia/tech/workshop"))
                .andExpect(status().isNotFound());
    }

    @Test
    void returnsReal404ForUnknownOrNestedEntityRoutes() throws Exception {
        mockMvc.perform(get("/districts/missing-entry"))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/tech/stonework/extra"))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/units/sentinel/extra"))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/districts/works/extra"))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/quests/Quest_A/extra"))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/quests.html"));
    }

    @Test
    void doesNotCaptureApiRoutes() throws Exception {
        mockMvc.perform(get("/api/tech"))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/units/sentinel"))
                .andExpect(status().isNotFound());
    }

    @Test
    void servesStaticFilesFromSpringResources() throws Exception {
        mockMvc.perform(get("/graphics/cog.svg"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("<svg")));

        mockMvc.perform(get("/favicon.ico"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/favicon-32x32.png"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/favicon-16x16.png"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/apple-touch-icon.png"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/manifest.json"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("\"Endless Workshop\"")));
    }

    @SpringBootConfiguration
    @EnableAutoConfiguration(exclude = {
            DataSourceAutoConfiguration.class,
            HibernateJpaAutoConfiguration.class,
            FlywayAutoConfiguration.class
    })
    @Import({FrontendController.class, SiteFiles.class, LegacySeoRedirectController.class, WebConfig.class})
    static class TestApplication {

        @Bean
        SiteVersion siteVersion() {
            return new SiteVersion("test");
        }
    }
}
