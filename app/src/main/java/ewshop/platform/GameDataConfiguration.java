package ewshop.platform;

import ewshop.atelier.GameFile;
import ewshop.core.GameData;
import java.nio.file.Path;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
class GameDataConfiguration {

    @Bean
    GameData gameData(@Value("${ewshop.game-data-file}") Path file) {
        return GameFile.read(file);
    }
}
