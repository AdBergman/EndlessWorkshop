package ewshop.api;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.GameData;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.stream.Stream;
import java.util.zip.GZIPOutputStream;
import org.assertj.core.api.SoftAssertions;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIf;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

/**
 * How much the answers weigh with Atelier's real file, packed as the server sends them. A page waits for its whole list, and most visitors come
 * with a phone. On a developer's machine only: the file is private. It prints the sizes.
 */
@SpringBootTest(classes = ewshop.Application.class, properties = "ewshop.game-data-file=../local-data/game-data.sqlite")
@AutoConfigureMockMvc
@ActiveProfiles("test")
@EnabledIf("theRealFileIsHere")
class RealAnswerSizesTest {
    private static final double MOST_KB_FOR_A_LIST = 36;
    private static final double MOST_KB_FOR_A_FACTION = 10;

    @Autowired private MockMvcTester site;
    @Autowired private GameData game;
    @Autowired private RequestMappingHandlerMapping requestMappingHandlerMapping;

    static boolean theRealFileIsHere() {
        return Files.exists(Path.of("..", "local-data", "game-data.sqlite"));
    }

    @Test
    void noListIsTooLongToWaitFor() {
        List<String> lists = requestMappingHandlerMapping.getHandlerMethods().keySet().stream().flatMap(mapping -> mapping.getPatternValues().stream())
                .filter(address -> address.startsWith("/api/game/") && !address.contains("{")).sorted().toList();

        assertThat(lists).contains("/api/game/units", "/api/game/effects");
        // Of the kinds with a table in the Codex this is the longest.
        weigh(Stream.concat(lists.stream(), Stream.of("/api/game/codex/rows?kind=trait")), MOST_KB_FOR_A_LIST);
    }

    @Test
    void noFactionIsTooLongToWaitFor() {
        weigh(Stream.concat(game.majorFactions().stream().map(faction -> faction.ref()), game.minorFactions().stream().map(faction -> faction.ref()))
                .map(faction -> "/api/game/factions/" + faction.key()), MOST_KB_FOR_A_FACTION);
    }

    private void weigh(Stream<String> addresses, double most) {
        var all = new SoftAssertions();
        addresses.forEach(address -> {
            double size = packed(address);
            System.out.printf("%6.1f KB of %.0f  %s%n", size, most, address);
            all.assertThat(size).as("KB of " + address).isBetween(0.0, most);
        });
        all.assertAll();
    }

    private double packed(String address) {
        var answer = site.get().uri(address).exchange();
        assertThat(answer).hasStatusOk();
        var bytes = new ByteArrayOutputStream();
        try (var packing = new GZIPOutputStream(bytes)) {
            packing.write(answer.getResponse().getContentAsByteArray());
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
        return bytes.size() / 1024.0;
    }
}
