package ewshop.encyclopedia;

import static java.util.stream.Collectors.joining;

import ewshop.core.GameData;
import ewshop.core.PageHead;
import ewshop.core.Ref;
import ewshop.core.Thing;
import ewshop.core.codex.Codex;
import ewshop.core.faction.MajorFaction;
import ewshop.core.faction.MinorFaction;
import ewshop.core.quest.Event;
import ewshop.core.quest.Quest;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Optional;
import java.util.function.Supplier;
import java.util.stream.Stream;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.DigestUtils;
import org.springframework.util.function.SingletonSupplier;
import org.springframework.web.servlet.function.HandlerFunction;
import org.springframework.web.servlet.function.RouterFunction;
import org.springframework.web.servlet.function.ServerRequest;
import org.springframework.web.servlet.function.ServerResponse;
import org.springframework.web.util.HtmlUtils;

/**
 * Every address that a search engine should know, written when it is first asked for: that takes a second. There are no dates in it: the game file has none, and a search
 * engine that finds one wrong date believes none of them.
 */
@Component
class Sitemap implements RouterFunction<ServerResponse> {
    private static final List<String> PAGES = List.of("/factions", "/factions?view=minor", "/factions?view=treaties",
            "/factions?view=custom", "/units", "/heroes", "/tech", "/cities", "/quests", "/quests?view=events", "/codex",
            "/codex?view=words", "/codex?view=effects", "/codex?view=winning",
            "/summary", "/mods", "/info");

    private final GameData game;
    private final Codex codex;
    private final Addresses addresses;
    private final Encyclopedia encyclopedia;
    private final ListPages lists;
    private final Supplier<Written> written = SingletonSupplier.of(this::write);

    private record Written(String xml, String etag) {}

    Sitemap(GameData game, Codex codex, Addresses addresses, Encyclopedia encyclopedia, ListPages lists) {
        this.game = game;
        this.codex = codex;
        this.addresses = addresses;
        this.encyclopedia = encyclopedia;
        this.lists = lists;
    }

    @Override
    public Optional<HandlerFunction<ServerResponse>> route(ServerRequest request) {
        boolean isAsked = request.path().equals("/sitemap.xml") && (request.method() == HttpMethod.GET || request.method() == HttpMethod.HEAD);
        return isAsked ? Optional.of(this::answer) : Optional.empty();
    }

    private ServerResponse answer(ServerRequest request) {
        Written sitemap = written.get();
        boolean isKnown = request.checkNotModified(sitemap.etag).isPresent();
        var response = ServerResponse.status(isKnown ? HttpStatus.NOT_MODIFIED : HttpStatus.OK).eTag(sitemap.etag).cacheControl(CacheControl.noCache());
        return isKnown ? response.build() : response.contentType(MediaType.APPLICATION_XML).body(sitemap.xml);
    }

    private Written write() {
        String xml = xml();
        // A strong one would keep the server from sending it compressed.
        return new Written(xml, "W/\"" + DigestUtils.md5DigestAsHex(xml.getBytes(StandardCharsets.UTF_8)) + "\"");
    }

    private String xml() {
        return addresses().map(address -> "<url><loc>" + HtmlUtils.htmlEscape(PageHead.SITE + address) + "</loc></url>\n")
                .collect(joining("", "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n",
                        "</urlset>\n"));
    }

    Stream<String> addresses() {
        Stream<Ref> withAPageOnTheSite = Stream.of(game.majorFactions().stream().map(MajorFaction::ref), game.minorFactions().stream().map(MinorFaction::ref),
                game.quests().quests().stream().filter(Quest::reachable).map(Quest::ref), game.quests().events().stream().map(Event::ref))
                .flatMap(refs -> refs);
        List<Listing> here = Stream.of(Listing.values()).filter(Listing::isHere).toList();
        Stream<Ref> withAPageHere = here.stream().flatMap(listing -> lists.thingsIn(listing).stream()).map(Thing::ref)
                .filter(thing -> codex.find(thing.key()).filter(entry -> encyclopedia.isWorthFinding(entry) && encyclopedia.hasItsOwnAddress(entry)).isPresent());
        return Stream.of(PAGES.stream(), withAPageOnTheSite.map(addresses::of), Stream.of(Addresses.ENCYCLOPEDIA), here.stream().map(Listing::address),
                withAPageHere.map(addresses::of)).flatMap(all -> all).distinct();
    }
}
