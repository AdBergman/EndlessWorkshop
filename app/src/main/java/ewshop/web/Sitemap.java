package ewshop.web;

import static java.util.stream.Collectors.joining;

import ewshop.domain.GameData;
import ewshop.domain.Ref;
import ewshop.domain.faction.MajorFaction;
import ewshop.domain.faction.MinorFaction;
import ewshop.domain.quest.Event;
import ewshop.domain.quest.Quest;
import java.util.List;
import java.util.stream.Stream;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.util.HtmlUtils;

/**
 * The pages of the site for search engines: its sections and their lists, and what has a page of its own. There are no dates in it: the game file
 * has none, and a search engine that finds one wrong date believes none of them.
 */
@Controller
class Sitemap {
    private static final List<String> PAGES = List.of("/factions", "/factions?view=minor", "/factions?view=treaties", "/factions?view=custom", "/units",
            "/heroes", "/tech", "/cities", "/quests", "/quests?view=events", "/codex", "/codex?view=words", "/codex?view=effects", "/codex?view=winning",
            "/summary", "/mods", "/info");

    private final String xml;

    Sitemap(GameData game, Addresses addresses) {
        Stream<Ref> withAPage = Stream.of(game.majorFactions().stream().map(MajorFaction::ref), game.minorFactions().stream().map(MinorFaction::ref),
                game.quests().quests().stream().filter(Quest::reachable).map(Quest::ref), game.quests().events().stream().map(Event::ref)).flatMap(refs -> refs);
        xml = Stream.concat(PAGES.stream(), withAPage.map(addresses::of))
                .map(address -> "<url><loc>" + HtmlUtils.htmlEscape(PageHead.SITE + address) + "</loc></url>\n")
                .collect(joining("", "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n", "</urlset>\n"));
    }

    @GetMapping("/sitemap.xml")
    ResponseEntity<String> sitemap() {
        return ResponseEntity.ok().contentType(MediaType.APPLICATION_XML).body(xml);
    }
}
