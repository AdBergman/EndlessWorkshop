package ewshop.encyclopedia;

import ewshop.core.GameData;
import ewshop.core.Kind;
import ewshop.core.OldBuilding;
import ewshop.core.OldBuildings;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

/**
 * Sends old links on from the Codex to where a District, an improvement, a resource, a hero, a skill, an item, a quest, a faction or a treaty
 * opens today.
 */
@Controller
class OldCodexLinks {
    /** They have a page of their own too, but the Codex still shows what an old link names. */
    private static final Set<Kind> STILL_IN_THE_CODEX = Set.of(Kind.TECHNOLOGY, Kind.UNIT);

    private final Addresses addresses;
    private final Map<String, OldBuilding> buildings;
    private final Set<String> heroes;

    OldCodexLinks(GameData game, Addresses addresses) {
        this.addresses = addresses;
        buildings = OldBuildings.of(game).old();
        heroes = Set.copyOf(game.oldHeroes());
    }

    /**
     * Not a permanent redirect: a browser would remember it, but the next version of the game can have another answer. An address with a view is of
     * the new Codex, where an Elder has an entry of his own.
     */
    @GetMapping(path = {"/codex", "/codex/"}, params = {"entry", "!view"})
    String open(@RequestParam String entry) {
        return addresses.ofElder(entry).or(() -> itsPage(entry)).or(() -> gone(entry))
                .map(address -> "redirect:" + address).orElse("forward:/codex.html");
    }

    private Optional<String> itsPage(String entry) {
        return addresses.find(entry).filter(thing -> !STILL_IN_THE_CODEX.contains(thing.kind())).flatMap(addresses::onTheSite);
    }

    /** The page says that it is gone and what is known of it, beside the list to look for something else in. */
    private Optional<String> gone(String entry) {
        return Optional.ofNullable(buildings.get(entry)).map(building -> Addresses.address("/cities?open={key}" + viewOf(building), entry))
                .or(() -> Optional.of(entry).filter(heroes::contains).map(hero -> Addresses.address("/heroes?open={key}", hero)));
    }

    private static String viewOf(OldBuilding building) {
        return building.isDistrict() ? "&view=districts" : "";
    }
}
