package ewshop.platform;

import static java.util.stream.Collectors.joining;
import static java.util.stream.Collectors.toMap;

import ewshop.core.GameData;
import ewshop.core.Piece;
import ewshop.core.Ref;
import jakarta.servlet.RequestDispatcher;
import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;
import org.springframework.stereotype.Component;
import org.springframework.web.util.HtmlUtils;

/**
 * All factions share one html file. A search engine reads the head of it before any script runs, so each faction gets its own title,
 * description and address there. The frontend writes the same ones: {@code FactionEntry.tsx}.
 */
@Component
public class FactionHead {
    private static final Pattern ADDRESS = Pattern.compile("/factions/([^/]+)/?");
    private static final Pattern TITLE = Pattern.compile("<title>([^<]+)</title>");
    private static final Pattern DESCRIPTION = Pattern.compile("<meta name=\"description\" content=\"([^\"]+)\"");
    private static final Pattern CANONICAL = Pattern.compile("<link rel=\"canonical\" href=\"([^\"]+)\"");
    /** It describes the list of all factions. */
    private static final Pattern ABOUT_THE_LIST = Pattern.compile("\\s*<script type=\"application/ld\\+json\">.*?</script>", Pattern.DOTALL);

    /** @param text what the list of all factions says about it */
    private record Faction(Ref ref, List<Piece> text) {}

    private final Map<String, Faction> factions;

    FactionHead(GameData game) {
        factions = Stream.concat(game.majorFactions().stream().map(faction -> new Faction(faction.ref(), faction.summary())),
                        game.minorFactions().stream().map(faction -> new Faction(faction.ref(), faction.introduction())))
                .collect(toMap(faction -> faction.ref.key(), faction -> faction));
    }

    /** @return the page as it is when the address names no faction */
    String write(HttpServletRequest request, String html) {
        return Optional.ofNullable(request.getAttribute(RequestDispatcher.FORWARD_REQUEST_URI))
                .map(address -> ADDRESS.matcher(address.toString())).filter(Matcher::matches)
                .flatMap(address -> Optional.ofNullable(factions.get(address.group(1))))
                .map(faction -> of(faction, html)).orElse(html);
    }

    /** The title, the description and the address stand in several tags. A page without them is sent as it is. */
    private static String of(Faction faction, String html) {
        Matcher title = TITLE.matcher(html);
        Matcher description = DESCRIPTION.matcher(html);
        Matcher address = CANONICAL.matcher(html);
        if (!title.find() || !description.find() || !address.find()) {
            return html;
        }
        // The game puts a space that never breaks beside an icon, and an icon is not in this text.
        String text = faction.text.stream().flatMap(piece -> piece.text().stream()).collect(joining()).replaceAll("(?U)\\s+", " ").strip();
        return ABOUT_THE_LIST.matcher(html).replaceAll("")
                .replace(title.group(1), HtmlUtils.htmlEscape(faction.ref.name()) + " | " + title.group(1))
                .replace(description.group(1), HtmlUtils.htmlEscape(text))
                .replace("\"" + address.group(1) + "\"", "\"" + address.group(1) + "/" + faction.ref.key() + "\"");
    }
}
