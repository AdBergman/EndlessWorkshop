package ewshop.platform;

import ewshop.core.GameVersion;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import org.springframework.util.DigestUtils;

/** Which data and which code an answer comes from. It changes with every new game data file and with every build of our code. */
public record SiteVersion(String value) {

    static SiteVersion of(GameVersion game, Instant built) {
        String both = game + " " + built;
        return new SiteVersion(DigestUtils.md5DigestAsHex(both.getBytes(StandardCharsets.UTF_8)).substring(0, 12));
    }
}
