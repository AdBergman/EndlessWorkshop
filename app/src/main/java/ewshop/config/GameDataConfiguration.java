package ewshop.config;

import ewshop.application.codex.Codex;
import ewshop.application.hint.Hints;
import ewshop.application.search.Search;
import ewshop.domain.GameData;
import ewshop.gamefile.GameFile;
import java.nio.file.Path;
import java.time.Instant;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.info.BuildProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
class GameDataConfiguration {

    @Bean
    GameData gameData(@Value("${ewshop.game-data-file}") Path file) {
        return GameFile.read(file);
    }

    /** Several addresses answer from it, and it holds an entry for every thing. */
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

    /** Started from the IDE there is no build time. Then every start is a new version, because the code may have changed. */
    @Bean
    SiteVersion siteVersion(GameData game, ObjectProvider<BuildProperties> build) {
        return SiteVersion.of(game.version(), build.stream().map(BuildProperties::getTime).findFirst().orElseGet(Instant::now));
    }
}
