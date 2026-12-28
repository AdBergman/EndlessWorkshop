package ewshop.encyclopedia;

import ewshop.core.GameData;
import ewshop.core.OldBuilding;
import ewshop.core.OldBuildings;
import ewshop.core.OldQuests;
import ewshop.core.Ref;
import ewshop.core.Thing;
import ewshop.core.Things;
import java.util.Optional;
import java.util.Set;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.util.UriComponentsBuilder;

/** Sends old links on from the Codex to where a District, an improvement, a resource, a hero, a skill, an item or a quest opens today. */
@Controller
class OldCodexLinks {
    private static final String CITIES = "/cities?open={key}";
    private static final String HEROES = "/heroes?open={key}";

    private final OldBuildings buildings;
    private final Things things;
    private final Set<String> heroes;
    private final OldQuests quests;

    OldCodexLinks(GameData game) {
        buildings = OldBuildings.of(game);
        things = game.things();
        heroes = Set.copyOf(game.oldHeroes());
        quests = OldQuests.of(game.quests().quests());
    }

    /** Not a permanent redirect: a browser would remember it, but the next version of the game can have another answer. */
    @GetMapping(path = {"/codex", "/codex/"}, params = "entry")
    String open(@RequestParam String entry) {
        return building(entry).or(() -> hero(entry)).or(() -> quest(entry)).map(address -> "redirect:" + address).orElse("forward:/codex.html");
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

    private static String address(String page, String key) {
        return UriComponentsBuilder.fromUriString(page).encode().buildAndExpand(key).toUriString();
    }
}
