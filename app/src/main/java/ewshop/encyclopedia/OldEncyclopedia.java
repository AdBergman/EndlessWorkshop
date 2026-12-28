package ewshop.encyclopedia;

import static ewshop.encyclopedia.Addresses.ENCYCLOPEDIA;
import static java.nio.charset.StandardCharsets.UTF_8;

import ewshop.core.GameData;
import ewshop.core.OldAddress;
import java.net.URI;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.function.HandlerFunction;
import org.springframework.web.servlet.function.RouterFunction;
import org.springframework.web.servlet.function.ServerRequest;
import org.springframework.web.servlet.function.ServerResponse;

/**
 * Sends every address of the old encyclopedia to where its thing stands today, in one step, or says that nothing stands there. It is asked
 * before the controllers, and leaves to them what still stands at the address asked for.
 */
@Component
class OldEncyclopedia implements RouterFunction<ServerResponse> {
    /** Older still, from before there was an encyclopedia. */
    private static final Pattern SHORT = Pattern.compile("/((?:abilities|heroes|tech|units)/[a-z0-9-]+)/?");
    private static final Pattern FULL = Pattern.compile(ENCYCLOPEDIA + "(?:/(.*?))?/?");
    private static final Pattern NAME = Pattern.compile("[a-z0-9]+(?:-[a-z0-9]+)*");
    private static final Set<HttpMethod> READING = Set.of(HttpMethod.GET, HttpMethod.HEAD);

    /** Where the site has these lists itself. */
    private static final Map<String, String> LISTS_ON_THE_SITE =
            Map.of("factions", "/factions", "minorfactions", "/factions?view=minor", "quests", "/quests");

    private final Addresses addresses;
    private final String version;

    OldEncyclopedia(GameData game, Addresses addresses) {
        this.addresses = addresses;
        this.version = game.version().game();
    }

    @Override
    public Optional<HandlerFunction<ServerResponse>> route(ServerRequest request) {
        String asked = request.path();
        Optional<String> address = READING.contains(request.method()) ? behindEncyclopedia(asked) : Optional.empty();
        if (address.isEmpty()) {
            return Optional.empty();
        }
        Optional<String> today = address.flatMap(this::whereItStands);
        boolean stillThere = today.filter(asked::equals).isPresent();
        return stillThere ? Optional.empty() : Optional.of(_ -> today.map(OldEncyclopedia::leadOn).orElseGet(() -> nothingAt(address.get())));
    }

    private static Optional<String> behindEncyclopedia(String path) {
        return Optional.of(FULL.matcher(path)).filter(Matcher::matches).or(() -> Optional.of(SHORT.matcher(path)).filter(Matcher::matches))
                .map(address -> Optional.ofNullable(address.group(1)).orElse(""));
    }

    private Optional<String> whereItStands(String address) {
        if (address.isEmpty()) {
            return Optional.of(ENCYCLOPEDIA);
        }
        if (address.contains("/")) {
            return addresses.thingAt(address).map(addresses::of);
        }
        return Optional.ofNullable(LISTS_ON_THE_SITE.get(address))
                .or(() -> Optional.of(address).filter(addresses::isAList).map(list -> ENCYCLOPEDIA + "/" + list));
    }

    /** For good, says the status to a search engine. A browser asks again each time, for the next version of the game can have another answer. */
    private static ServerResponse leadOn(String address) {
        return ServerResponse.status(HttpStatus.MOVED_PERMANENTLY).location(URI.create(address)).cacheControl(CacheControl.noCache()).build();
    }

    private ServerResponse nothingAt(String address) {
        Optional<OldAddress> old = addresses.whatItMeant(address);
        MissingPage page = old.map(known -> MissingPage.gone(known, Addresses.listIn(address), version)).orElseGet(() -> MissingPage.neverThere(nameIn(address)));
        return ServerResponse.status(old.isPresent() ? HttpStatus.GONE : HttpStatus.NOT_FOUND).cacheControl(CacheControl.noCache())
                .contentType(new MediaType(MediaType.TEXT_HTML, UTF_8)).body(page.html());
    }

    /** What to search for. Behind the name an address can have a key. */
    private static Optional<String> nameIn(String address) {
        String[] parts = address.split("/");
        return Optional.of(parts[Math.min(1, parts.length - 1)]).filter(name -> NAME.matcher(name).matches()).map(name -> name.replace('-', ' '));
    }
}
