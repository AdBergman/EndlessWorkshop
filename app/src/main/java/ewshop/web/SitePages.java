package ewshop.web;

import ewshop.application.codex.Codex;
import ewshop.application.heading.Heading;
import ewshop.application.old.OldBuildings;
import ewshop.domain.GameData;
import ewshop.domain.Kind;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import jakarta.servlet.http.HttpServletRequest;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.servlet.ModelAndView;

/**
 * The html file for each address of a page. The file of a section has the head for the section itself. What shares that file and is something of
 * its own, such as one faction or the list of events, gets another head.
 */
@Controller
class SitePages {
    private static final String SECTION = "/{section:factions|tech|units|heroes|cities|summary|codex|quests|mods|info}";
    /** The same words as in {@code routeSeo.ts}. */
    private static final Map<String, Heading> LISTS = Map.of(
            "/factions?view=minor", Heading.of("Minor factions and what they give",
                    "Every minor faction of Endless Legend 2: how it meets you, what it gives to the empire it joins, and what winning it over costs."),
            "/factions?view=treaties", Heading.of("Treaties, what they cost and do",
                    "Every treaty and declaration of Endless Legend 2: what it does, what it costs to propose and to revoke, and when you can use it."),
            "/factions?view=custom", Heading.of("Custom faction, all traits and points",
                    "Every trait for a custom faction in Endless Legend 2: what it does and costs, what it cannot go with, and what an affinity brings."),
            "/quests?view=events", Heading.of("Events, every choice and reward",
                    "Every event of Endless Legend 2 by trigger, with every choice and its effects."),
            "/codex?view=words", Heading.of("Words of the game, what each means",
                    "Every word that Endless Legend 2 explains, from A to Z, with the first sentence of what the game says about it."),
            "/codex?view=effects", Heading.of("Abilities and statuses, what each does",
                    "Every ability and status of Endless Legend 2 with its icon: what it does, how long it stays, and who brings it."),
            "/codex?view=winning", Heading.of("Victory conditions, how to win",
                    "Every way to win a game of Endless Legend 2, the deeds, and what difficulty and game speed change."));

    private final Map<String, Heading> factions = new HashMap<>();
    private final Codex codex;
    private final Addresses addresses;
    private final Map<String, Integer> eras = new HashMap<>();
    /** The table opens the resource for its extractor. */
    private final Map<String, String> resources = new HashMap<>();
    private final OldBuildings oldBuildings;

    SitePages(GameData game, Codex codex, Addresses addresses) {
        this.codex = codex;
        this.addresses = addresses;
        game.technologies().technologies().forEach(one -> one.era().ifPresent(era -> eras.put(one.ref().key(), era)));
        game.cities().resources().forEach(one -> one.extractor().ifPresent(extractor -> resources.put(extractor.ref().key(), one.ref().key())));
        this.oldBuildings = OldBuildings.of(game);
        game.majorFactions().forEach(faction -> addFaction(faction.ref(), "Faction, playstyle and traits", faction.summary()));
        game.minorFactions().forEach(faction -> addFaction(faction.ref(), "Minor faction", faction.introduction()));
    }

    /** The same as in {@code FactionEntry.tsx}. */
    private void addFaction(Ref faction, String what, List<Piece> summary) {
        factions.put(faction.key(), Heading.of(faction.name() + " · " + what, EntryHeading.words(summary)));
    }

    @GetMapping({"", "/"})
    String start() {
        return "forward:/index.html";
    }

    @GetMapping({SECTION, SECTION + "/"})
    ModelAndView section(@PathVariable String section, @RequestParam(defaultValue = "") String view, @RequestParam(defaultValue = "") String open,
                         HttpServletRequest request) {
        String address = "/" + section + "?view=" + view;
        Optional<Heading> list = Optional.ofNullable(LISTS.get(address));
        return rowOf(section, resources.getOrDefault(open, open)).or(() -> list)
                .map(heading -> PageHead.of(heading, list.isPresent() ? address : "/" + section).in(section, request))
                .orElseGet(() -> new ModelAndView("forward:/" + section + ".html"));
    }

    /** What is open in the table of this page. The address in the head stays that of the page, for the row is only a view of it. */
    private Optional<Heading> rowOf(String section, String open) {
        return codex.find(open).filter(entry -> entry.ref().kind() != Kind.HERO_SKILL_TREE)
                .filter(entry -> addresses.of(entry.ref()).matches("/" + section + "\\?(.*&)?open=.*"))
                .map(entry -> eras.containsKey(open) ? EntryHeading.inEra(entry, eras.get(open)) : EntryHeading.of(entry));
    }

    @GetMapping({"/factions/{key}", "/factions/{key}/"})
    ModelAndView faction(@PathVariable String key, HttpServletRequest request) {
        return Optional.ofNullable(factions.get(key)).map(faction -> PageHead.of(faction, Addresses.address("/factions/{key}", key)).in("factions", request))
                .orElseGet(() -> PageHead.nothingHere("No such faction", "factions", request));
    }

    /**
     * For an old key of a District the page leads to what took its place, so that is no wrong address. Links to the old Codex have no view:
     * {@link OldCodexLinks}.
     */
    @GetMapping(path = {"/codex", "/codex/"}, params = {"view=entry", "entry", "entry!="})
    ModelAndView entry(@RequestParam String entry, HttpServletRequest request) {
        return codex.find(entry).or(() -> oldBuildings.find(entry).map(Ref::key).flatMap(codex::find))
                .map(found -> PageHead.of(EntryHeading.of(found), Addresses.address(Addresses.ENTRY, found.ref().key())).in("codex", request))
                .orElseGet(() -> PageHead.nothingHere("No such entry", "codex", request));
    }
}
