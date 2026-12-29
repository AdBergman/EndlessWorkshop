package ewshop.web;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

/** On the html files that the frontend really has. */
class HeadWriterTest {
    private static String theFile(String name) throws IOException {
        return Files.readString(Path.of("..", "frontend", name));
    }

    @ParameterizedTest
    @ValueSource(strings = {"codex.html", "factions.html", "quests.html"})
    void everythingThatDescribesThePageIsThereOnceAndNothingOfTheFileIsLeft(String file) throws IOException {
        var head = new PageHead("Rope & <Knot> $1 | Game", Optional.of("Says \"hold\"."), Optional.of("/codex?view=entry&entry=Rope"), true);

        assertThat(HeadWriter.write(head, theFile(file))).containsOnlyOnce("<title>").contains("<title>Rope &amp; &lt;Knot&gt; $1 | Game</title>")
                .containsOnlyOnce("name=\"description\"").contains("name=\"description\" content=\"Says &quot;hold&quot;.\"", "property=\"og:description\"")
                .containsOnlyOnce("name=\"robots\"").contains("name=\"robots\" content=\"index, follow\"")
                .containsOnlyOnce("rel=\"canonical\"").contains("rel=\"canonical\" href=\"https://endlessworkshop.dev/codex?view=entry&amp;entry=Rope\"")
                .containsOnlyOnce("property=\"og:url\"").containsOnlyOnce("property=\"og:title\"").contains("property=\"og:site_name\"")
                .doesNotContain("ld+json");
    }

    @Test
    void aPageThatNobodyShouldFindHasNoAddress() throws IOException {
        var head = new PageHead("Page not found", Optional.empty(), Optional.empty(), false);

        assertThat(HeadWriter.write(head, theFile("index.html"))).contains("name=\"robots\" content=\"noindex\"")
                .doesNotContain("canonical", "og:url", "\"description\"");
    }
}
