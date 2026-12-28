package ewshop.encyclopedia;

import static java.util.stream.Collectors.toSet;

import ewshop.core.GameData;
import ewshop.core.OldBuilding;
import ewshop.core.OldBuildings;
import ewshop.core.OldFactions;
import ewshop.core.OldQuests;
import ewshop.core.Ref;
import ewshop.core.Thing;
import ewshop.core.Things;
import ewshop.core.faction.MajorFaction;
import ewshop.core.faction.MinorFaction;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Stream;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.util.UriComponentsBuilder;

/**
 * Sends old links on from the Codex to where a District, an improvement, a resource, a hero, a skill, an item, a quest, a faction or a treaty
 * opens today.
 */
@Controller
class OldCodexLinks {
    private static final String CITIES = "/cities?open={key}";
    private static final String HEROES = "/heroes?open={key}";
    private static final String FACTION = "/factions/{key}";
    private static final String WHAT_A_FACTION_GIVES = FACTION + "#gets";
    private static final String TREATIES = "/factions?view=treaties&open={key}";

    private final OldBuildings buildings;
    private final Things things;
    private final Set<String> heroes;
    private final OldQuests quests;
    private final OldFactions factions;
    /** The keys of an Elder, as a councilor and as a hero, and that of his minor faction. */
    private final Map<String, String> elders = new HashMap<>();
    private final Set<String> treaties;

    OldCodexLinks(GameData game) {
        buildings = OldBuildings.of(game);
        things = game.things();
        heroes = Set.copyOf(game.oldHeroes());
        quests = OldQuests.of(game.quests().quests());
        factions = new OldFactions(Stream.concat(game.majorFactions().stream().map(MajorFaction::ref), game.minorFactions().stream().map(MinorFaction::ref))
                .toList());
        game.minorFactions().forEach(this::addItsElder);
        treaties = game.treaties().all().stream().map(treaty -> treaty.ref().key()).collect(toSet());
    }

    /** The key of the hero is the end of the key of the councilor. */
    private void addItsElder(MinorFaction faction) {
        String councilor = faction.elder().ref().key();
        elders.put(councilor, faction.ref().key());
        heroes.stream().filter(hero -> councilor.endsWith("_" + hero)).forEach(hero -> elders.put(hero, faction.ref().key()));
    }

    /**
     * Not a permanent redirect: a browser would remember it, but the next version of the game can have another answer. An address with a view is of
     * the new Codex, where an Elder has an entry of his own.
     */
    @GetMapping(path = {"/codex", "/codex/"}, params = {"entry", "!view"})
    String open(@RequestParam String entry) {
        return building(entry).or(() -> elder(entry)).or(() -> hero(entry)).or(() -> quest(entry)).or(() -> treaty(entry)).or(() -> faction(entry))
                .map(address -> "redirect:" + address).orElse("forward:/codex.html");
    }

    /** The page finds the list by the key. It says that a building is gone, beside the list to look for something else in. */
    private Optional<String> building(String entry) {
        return buildings.find(entry).map(Ref::key).map(today -> address(CITIES, today))
                .or(() -> Optional.ofNullable(buildings.old().get(entry)).map(gone -> address(CITIES, gone.key()) + viewOf(gone)));
    }

    private static String viewOf(OldBuilding building) {
        return building.isDistrict() ? "&view=districts" : "";
    }

    /** The page says what is known of a hero or an item that no list has. */
    private Optional<String> hero(String entry) {
        return things.find(entry).map(Thing::ref).flatMap(thing -> Optional.ofNullable(switch (thing.kind()) {
            case HERO, HERO_SKILL, HERO_SKILL_TREE -> HEROES;
            case EQUIPMENT -> HEROES + "&view=equipment";
            default -> null;
        })).or(() -> heroes.contains(entry) ? Optional.of(HEROES) : Optional.empty()).map(page -> address(page, entry));
    }

    private Optional<String> quest(String entry) {
        return quests.find(entry).map(quest -> OldQuestLinks.addressOf(quest.key(), ""));
    }

    /** An Elder has no page of his own: he comes with his minor faction. */
    private Optional<String> elder(String entry) {
        return Optional.ofNullable(elders.get(entry)).map(faction -> address(WHAT_A_FACTION_GIVES, faction));
    }

    private Optional<String> treaty(String entry) {
        return Optional.of(entry).filter(treaties::contains).map(key -> address(TREATIES, key));
    }

    private Optional<String> faction(String entry) {
        return factions.find(entry).map(faction -> address(FACTION, faction.key()));
    }

    private static String address(String page, String key) {
        return UriComponentsBuilder.fromUriString(page).encode().buildAndExpand(key).toUriString();
    }
}
