package ewshop.config;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.GameVersion;
import ewshop.gamefile.GameFile;
import ewshop.testing.TestGameFile;
import java.nio.file.Path;
import java.time.Instant;
import org.junit.jupiter.api.Test;

class SiteVersionTest {
    private static final Instant BUILT = Instant.parse("2030-01-02T03:04:05Z");

    @Test
    void twoStartsWithTheSameFileAndBuildAreTheSameVersion() {
        Path file = TestGameFile.create();

        assertThat(SiteVersion.of(GameFile.read(file).version(), BUILT)).isEqualTo(SiteVersion.of(GameFile.read(file).version(), BUILT));
    }

    @Test
    void otherDataOrAnotherBuildIsAnotherVersion() {
        var game = new GameVersion("0.1", "lamps");

        assertThat(SiteVersion.of(game, BUILT))
                .isNotEqualTo(SiteVersion.of(new GameVersion("0.1", "herons"), BUILT))
                .isNotEqualTo(SiteVersion.of(new GameVersion("0.2", "lamps"), BUILT))
                .isNotEqualTo(SiteVersion.of(game, BUILT.plusSeconds(1)));
    }
}
