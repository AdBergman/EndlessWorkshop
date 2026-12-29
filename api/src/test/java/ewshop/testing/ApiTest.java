package ewshop.testing;

import ewshop.application.codex.Codex;
import ewshop.application.hint.Hints;
import ewshop.application.search.Search;
import ewshop.domain.GameData;
import ewshop.gamefile.GameFile;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import org.springframework.boot.SpringBootConfiguration;
import org.springframework.boot.autoconfigure.EnableAutoConfiguration;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.ComponentScan;

/** The normal test of an answer: a request to the controllers, which know the invented game file. All such tests share one start. */
@Target(ElementType.TYPE)
@Retention(RetentionPolicy.RUNTIME)
@SpringBootTest(classes = ApiTest.OnlyTheApi.class)
@AutoConfigureMockMvc
public @interface ApiTest {

    /** What {@code GameDataConfiguration} does for the site. That one is in app, where this module cannot look. */
    @SpringBootConfiguration
    @EnableAutoConfiguration
    @ComponentScan("ewshop.api")
    class OnlyTheApi {
        @Bean
        GameData gameData() {
            return GameFile.read(TestGameFile.create());
        }

        @Bean
        Codex codex(GameData game) {
            return Codex.of(game);
        }

        @Bean
        Hints hints(GameData game, Codex codex) {
            return Hints.of(game, codex);
        }

        @Bean
        Search search(GameData game, Codex codex) {
            return Search.of(game, codex);
        }
    }
}
