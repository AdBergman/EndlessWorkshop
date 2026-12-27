package ewshop.atelier;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import ewshop.testing.TestGameFile;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class GameFileTest {
    @TempDir Path folder;

    @Test
    void aMissingFileStopsTheStartAndIsNotCreated() {
        Path missing = folder.resolve("game-data.sqlite");

        assertThatThrownBy(() -> GameFile.read(missing)).hasMessageContaining("no game data file at").hasMessageContaining("README");
        assertThat(missing).doesNotExist();
    }

    @Test
    void anotherFileStopsTheStart() throws IOException {
        Path other = Files.writeString(folder.resolve("other.sqlite"), "This is not a database, but it is long enough to look like one.");

        assertThatThrownBy(() -> GameFile.read(other)).hasMessageContaining("not a game data file");
    }

    @Test
    void readingLeavesTheFileAsItWas() throws IOException {
        Path file = TestGameFile.create();
        byte[] before = Files.readAllBytes(file);

        GameFile.read(file);

        assertThat(Files.readAllBytes(file)).isEqualTo(before);
        assertThat(file.resolveSibling(file.getFileName() + "-journal")).doesNotExist();
    }
}
