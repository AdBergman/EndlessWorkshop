package ewshop.encyclopedia;

import ewshop.core.GameData;
import ewshop.core.Kind;
import ewshop.core.OldAddress;
import ewshop.core.OldBuilding;
import ewshop.core.OldBuildings;
import ewshop.core.OldThings;
import ewshop.core.Ref;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Pattern;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

/**
 * Sends old links on from the Codex to where a District, an improvement, a resource, a hero, a skill, an item, a quest, a faction or a treaty
 * opens today, and what has another key today to its entry. The name of what is gone stands in the box of the search.
 */
@Controller
class OldCodexLinks {
    /** They have a page of their own too, but the Codex still shows what an old link names. */
    private static final Set<Kind> STILL_IN_THE_CODEX = Set.of(Kind.TECHNOLOGY, Kind.UNIT);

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
     * the new Codex, where an Elder has an entry of his own.
     */
    @GetMapping(path = {"/codex", "/codex/"}, params = {"entry", "!view"})
    String open(@RequestParam String entry) {
        return addresses.ofElder(entry).or(() -> itsPage(entry)).or(() -> gone(entry)).or(() -> underAnotherKeyOrName(entry))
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

    /** Empty for what the Codex has under this key. */
    private Optional<String> underAnotherKeyOrName(String entry) {
        Optional<Ref> today = addresses.find(entry);
        if (entry.isBlank() || today.filter(thing -> isItsKey(entry, thing)).isPresent()) {
            return Optional.empty();
        }
        String name = nameOf(entry);
        return Optional.of(today.or(() -> addresses.ofOldKey(entry).flatMap(addresses::thingAt)).or(() -> addresses.named(name, entry))
                .map(addresses::onTheSiteOrInTheCodex).orElseGet(() -> Addresses.address("/codex?view=contents&q={name}", name)));
    }

    private static boolean isItsKey(String entry, Ref thing) {
        return OldThings.inAddress(entry).equals(OldThings.inAddress(thing.key()));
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
