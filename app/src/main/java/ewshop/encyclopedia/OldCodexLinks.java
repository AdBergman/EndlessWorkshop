package ewshop.encyclopedia;

import ewshop.core.GameData;
import ewshop.core.OldBuilding;
import ewshop.core.OldBuildings;
import ewshop.core.OldQuests;
import ewshop.core.Ref;
import java.util.Optional;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.util.UriComponentsBuilder;

/** Sends old links to what the Codex had once on to where it opens today: a District, an improvement, a resource or a quest. */
@Controller
class OldCodexLinks {
    private final OldBuildings buildings;
    private final OldQuests quests;

    OldCodexLinks(GameData game) {
        buildings = OldBuildings.of(game);
        quests = OldQuests.of(game.quests().quests());
    }

    /** Not a permanent redirect: a browser would remember it, but the next version of the game can have another answer. */
    @GetMapping(path = {"/codex", "/codex/"}, params = "entry")
    String open(@RequestParam String entry) {
        return buildings.find(entry).map(Ref::key).map(OldCodexLinks::addressOf)
                .or(() -> Optional.ofNullable(buildings.old().get(entry)).map(OldCodexLinks::addressOf))
                .or(() -> quests.find(entry).map(quest -> OldQuestLinks.addressOf(quest.key(), "")))
                .map(address -> "redirect:" + address).orElse("forward:/codex.html");
    }

    /** The page finds the list by the key. */
    private static String addressOf(String key) {
        return UriComponentsBuilder.fromPath("/cities").queryParam("open", "{key}").encode().buildAndExpand(key).toUriString();
    }

    /** The page says that it is gone, beside the list to look for something else in. */
    private static String addressOf(OldBuilding gone) {
        return addressOf(gone.key()) + (gone.isDistrict() ? "&view=districts" : "");
    }
}
