package ewshop.encyclopedia;

import static ewshop.encyclopedia.Addresses.ENCYCLOPEDIA;

import ewshop.core.GameData;
import ewshop.core.OldAddress;
import ewshop.core.PageHead;
import ewshop.core.Ref;
import ewshop.core.Thing;
import ewshop.core.codex.Codex;
import ewshop.core.codex.Entry;
import java.net.URI;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.function.HandlerFunction;
import org.springframework.web.servlet.function.RouterFunction;
import org.springframework.web.servlet.function.ServerRequest;
import org.springframework.web.servlet.function.ServerResponse;

/**
 * One page for every thing of the game, for search engines and for whoever comes from one. An address where nothing stands any more leads to
 * where its thing stands today, in one step, or says that it is gone. Every page is made when it is asked for.
 */
@Component
class Encyclopedia implements RouterFunction<ServerResponse> {
    /** Older still, from before there was an encyclopedia. */
    private static final Pattern SHORT = Pattern.compile("/((?:abilities|heroes|tech|units)/[a-z0-9-]+)/?");
    private static final Pattern FULL = Pattern.compile(ENCYCLOPEDIA + "(?:/(.*?))?/?");
    private static final Pattern NAME = Pattern.compile("[a-z0-9]+(?:-[a-z0-9]+)*");
    private static final Set<HttpMethod> READING = Set.of(HttpMethod.GET, HttpMethod.HEAD);

    private final Addresses addresses;
    private final Codex codex;
    private final GameData game;
    private final AllFacts facts;
    private final Namesakes namesakes;
    private final SearchResults results;
    private final EntryPage entries;
    private final ListPages lists;
    private final MissingPages missing;

    Encyclopedia(GameData game, Codex codex, Addresses addresses, AllFacts facts, ListPages lists, MissingPages missing) {
        this.addresses = addresses;
        this.codex = codex;
        this.game = game;
        this.facts = facts;
        this.namesakes = new Namesakes(codex::find, addresses, facts);
        this.results = new SearchResults(facts, namesakes, () -> game.things().byKey().values().stream().map(Thing::ref)
                .filter(thing -> addresses.find(thing.key()).filter(thing::equals).isPresent() && addresses.of(thing).startsWith(ENCYCLOPEDIA))
                .flatMap(thing -> codex.find(thing.key()).stream())
                .filter(entry -> isWorthFinding(entry) && hasItsOwnAddress(entry)));
        this.entries = new EntryPage(addresses, facts, game.codex().statuses(), new GameWords(addresses, game.codex().drafts()),
                lists.thingsIn(Listing.UNITS_OF_THE_GAME).size());
        this.lists = lists;
        this.missing = missing;
    }

    @Override
    public Optional<HandlerFunction<ServerResponse>> route(ServerRequest request) {
        return Optional.of(request.path()).filter(_ -> isReading(request)).flatMap(Encyclopedia::behindEncyclopedia)
                .map(address -> asked -> answer(asked, address));
    }

    static boolean isReading(ServerRequest request) {
        return isReading(request.method());
    }

    static boolean isReading(HttpMethod method) {
        return READING.contains(method);
    }

    private static Optional<String> behindEncyclopedia(String path) {
        return Optional.of(FULL.matcher(path)).filter(Matcher::matches).or(() -> Optional.of(SHORT.matcher(path)).filter(Matcher::matches))
                .map(address -> Optional.ofNullable(address.group(1)).orElse(""));
    }

    private ServerResponse answer(ServerRequest request, String address) {
        Optional<String> today = whereItStands(address);
        if (today.isEmpty()) {
            Optional<OldAddress> old = addresses.whatItMeant(address);
            return old.map(known -> send(request, HttpStatus.GONE, missing.gone(known, Addresses.listIn(address))))
                    .orElseGet(() -> send(request, HttpStatus.NOT_FOUND, missing.neverThere(nameIn(address))));
        }
        return today.get().equals(request.path()) ? send(request, HttpStatus.OK, pageAt(address)) : leadOn(today.get());
    }

    private Optional<String> whereItStands(String address) {
        if (address.isEmpty()) {
            return Optional.of(ENCYCLOPEDIA);
        }
        return address.contains("/") ? addresses.thingAt(address).map(addresses::of) : Listing.of(address).map(Listing::address);
    }

    /** For good, says the status to a search engine. A browser asks again each time, for the next version of the game can have another answer. */
    private static ServerResponse leadOn(String address) {
        return ServerResponse.status(HttpStatus.MOVED_PERMANENTLY).location(URI.create(address)).cacheControl(CacheControl.noCache()).build();
    }

    /** What sends the html files writes the head into this one. */
    private static ServerResponse send(ServerRequest request, HttpStatus status, PageHead head) {
        return send(request, status, head, "encyclopedia");
    }

    static ServerResponse send(ServerRequest request, HttpStatus status, PageHead head, String file) {
        request.servletRequest().setAttribute(PageHead.IN_REQUEST, head);
        return ServerResponse.status(status).render("forward:/" + file + ".html");
    }

    private PageHead pageAt(String address) {
        if (address.isEmpty()) {
            return lists.front();
        }
        return Listing.of(address).map(lists::of).orElseGet(() -> pageOf(addresses.thingAt(address).orElseThrow()));
    }

    PageHead pageOf(Ref thing) {
        Entry entry = codex.find(thing.key()).orElseThrow();
        Html content = Html.all(entries.of(entry), Html.styled("p", "version", Html.text(SearchResult.version(game))));
        SearchResult result = results.of(entry);
        return new PageHead(result.title(), Optional.of(result.description()), Optional.of(addresses.of(namesakes.mainOf(entry))), isWorthFinding(entry),
                content.code());
    }

    /** Neither what no player can meet or get, nor a page with hardly more than a name. */
    boolean isWorthFinding(Entry entry) {
        return game.things().find(entry.ref().key()).filter(Thing::listed).isPresent() && !ThinPages.isThin(entry, facts.of(entry));
    }

    /** Of two that say the same only one belongs into the sitemap. */
    boolean hasItsOwnAddress(Entry entry) {
        return namesakes.mainOf(entry).equals(entry.ref());
    }

    /** What to search for: behind the word for its kind, and before a key. "//" has no part at all. */
    static Optional<String> nameIn(String address) {
        return Stream.of(address.split("/")).limit(2).reduce((_, last) -> last).filter(name -> NAME.matcher(name).matches())
                .map(name -> name.replace('-', ' '));
    }
}
