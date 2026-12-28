package ewshop.encyclopedia;

import ewshop.core.GameData;
import ewshop.core.OldAddress;
import ewshop.core.OldBuilding;
import ewshop.core.OldBuildings;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Pattern;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

/**
 * The old Codex had everything at {@code /codex?entry=}, and those links stay out there for good. Each leads to the page that the thing has
 * today, or to its entry in the Codex. The name of what is gone stands in the box of the search.
 */
@Controller
class OldCodexLinks {
    private static final Pattern KIND_OF_AN_ACTION = Pattern.compile("^[A-Za-z]*ActionType");
    private static final Pattern BETWEEN_WORDS = Pattern.compile("_+|(?<=[a-z0-9])(?=[A-Z])");

    private final Addresses addresses;
    private final Map<String, OldBuilding> buildings;
    private final Set<String> heroes;
    private final Map<String, String> names;

    @Autowired
    OldCodexLinks(GameData game, Addresses addresses) {
        this(game, addresses, OldAddress.namesOfOthers());
    }

    /** @param names of the keys that had no address in the old encyclopedia */
    OldCodexLinks(GameData game, Addresses addresses, Map<String, String> names) {
        this.names = names;
        this.addresses = addresses;
        buildings = OldBuildings.of(game).old();
        heroes = Set.copyOf(game.oldHeroes());
    }

    /**
     * Not a permanent redirect: a browser would remember it, but the next version of the game can have another answer. An address with a view is of
     * the new Codex, where an Elder has an entry of his own, and one with "old" is of the old page itself.
     */
    @GetMapping(path = {"/codex", "/codex/"}, params = {"entry", "!view", "!old"})
    String open(@RequestParam String entry) {
        if (entry.isBlank()) {
            return "forward:/codex.html";
        }
        return "redirect:" + addresses.ofElder(entry).or(() -> addresses.find(entry).flatMap(addresses::onTheSite)).or(() -> gone(entry))
                .orElseGet(() -> inTheCodex(entry));
    }

    /** The page says that it is gone and what is known of it, beside the list to look for something else in. */
    private Optional<String> gone(String entry) {
        return Optional.ofNullable(buildings.get(entry)).map(building -> Addresses.address("/cities?open={key}" + viewOf(building), entry))
                .or(() -> Optional.of(entry).filter(heroes::contains).map(hero -> Addresses.address("/heroes?open={key}", hero)));
    }

    /** Its entry, also under another key or by its name. */
    private String inTheCodex(String entry) {
        String name = nameOf(entry);
        return addresses.find(entry).or(() -> addresses.ofOldKey(entry).flatMap(addresses::thingAt)).or(() -> addresses.named(name, entry))
                .map(addresses::onTheSiteOrInTheCodex).orElseGet(() -> Addresses.address("/codex?q={name}", name));
    }

    /** The old site made a name out of the key where the game had none, and so do we where only the key is known. */
    private String nameOf(String entry) {
        return Optional.ofNullable(names.get(entry)).or(() -> addresses.ofOldKey(entry).map(address -> Addresses.nameIn(address).replace('-', ' ')))
                .orElseGet(() -> BETWEEN_WORDS.matcher(KIND_OF_AN_ACTION.matcher(entry).replaceFirst("")).replaceAll(" ").strip());
    }

    private static String viewOf(OldBuilding building) {
        return building.isDistrict() ? "&view=districts" : "";
    }
}
