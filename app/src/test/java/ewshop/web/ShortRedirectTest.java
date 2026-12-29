package ewshop.web;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.testing.TestGameFile;
import java.io.IOException;
import java.net.InetAddress;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.ContextConfiguration;

/**
 * Asks as nginx does, with HTTP/1.0 and without https, over the net: it is Tomcat that writes the whole address. One of every kind of old link.
 */
@SpringBootTest(classes = ewshop.Application.class, webEnvironment = WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@ContextConfiguration(initializers = TestGameFile.class)
class ShortRedirectTest {
    @LocalServerPort int port;

    @ParameterizedTest
    @CsvSource({
            "/codex?entry=Faction_Reed,       302, /factions/Faction_Reed",
            "/codex?entry=Nothing,            302, /codex?q=Nothing",
            "/quests?quest=Story_Reed_1,      302, /quests/Story_Reed_1",
            "/quests/Story_Reed_1/Branch_A,   302, /quests/Story_Reed_1",
            "/tech?tech=nothing,              302, /tech?q=nothing",
            "/encyclopedia/units,             301, /units"})
    void anOldLinkLeadsToAnAddressWithoutTheNameOfTheSite(String old, int status, String today) throws IOException {
        assertThat(answerTo(old).lines()).anyMatch(line -> line.startsWith("HTTP/1.1 " + status)).contains("Location: " + today);
    }

    private String answerTo(String address) throws IOException {
        try (var line = new Socket(InetAddress.getLoopbackAddress(), port)) {
            line.getOutputStream().write("GET %s HTTP/1.0\r\nHost: endless.example\r\n\r\n".formatted(address).getBytes(StandardCharsets.US_ASCII));
            return new String(line.getInputStream().readAllBytes(), StandardCharsets.UTF_8);
        }
    }
}
