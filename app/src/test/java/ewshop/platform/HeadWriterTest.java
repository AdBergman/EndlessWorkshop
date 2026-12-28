package ewshop.platform;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.core.PageHead;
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
    @ValueSource(strings = {"encyclopedia.html", "units.html"})
    void everythingThatDescribesThePageIsThereOnceAndNothingOfTheFileIsLeft(String file) throws IOException {
        var head = new PageHead("Rope & <Knot> | Game", Optional.of("Says \"hold\"."), Optional.of("/encyclopedia/tech/rope"), true, "<h1>Rope</h1>");

        assertThat(HeadWriter.write(head, theFile(file))).containsOnlyOnce("<title>").contains("<title>Rope &amp; &lt;Knot&gt; | Game</title>")
                .containsOnlyOnce("name=\"description\"").contains("name=\"description\" content=\"Says &quot;hold&quot;.\"", "property=\"og:description\"")
                .containsOnlyOnce("name=\"robots\"").contains("name=\"robots\" content=\"index, follow\"")
                .containsOnlyOnce("rel=\"canonical\"").contains("rel=\"canonical\" href=\"https://endlessworkshop.dev/encyclopedia/tech/rope\"")
                .containsOnlyOnce("property=\"og:url\"").containsOnlyOnce("property=\"og:title\"").contains("property=\"og:site_name\"")
                .doesNotContain("ld+json");
    }

    /** React takes away what stands in the place of the page before the page is there, so the text stands beside it. */
    @ParameterizedTest
    @ValueSource(strings = {"factions.html", "quests.html", "codex.html"})
    void whatAScriptDrawsHasTheTextBesideItsPlace(String file) throws IOException {
        var head = new PageHead("Rope | Game", Optional.empty(), Optional.empty(), true, "<h1>Rope: $1</h1>");

        assertThat(HeadWriter.write(head, theFile(file)))
                .containsOnlyOnce("<div id=\"root\"></div>\n<div id=\"sent\" class=\"page written\"><h1>Rope: $1</h1></div>");
        assertThat(theFile(file)).doesNotContain("id=\"sent\"");
    }

    @Test
    void aPageThatNobodyShouldFindHasNoAddress() throws IOException {
        var head = new PageHead("Page gone", Optional.empty(), Optional.empty(), false, "<h1>Cost: $1 \\ 2</h1>");

        assertThat(HeadWriter.write(head, theFile("encyclopedia.html"))).contains("name=\"robots\" content=\"noindex\"", "<main class=\"written\"><h1>Cost: $1 \\ 2</h1></main>")
                .doesNotContain("canonical", "og:url", "\"description\"");
    }
}
