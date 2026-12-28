package ewshop.encyclopedia;

import ewshop.core.GameData;
import ewshop.core.OldBuilding;
import ewshop.core.OldBuildings;
import ewshop.core.Ref;
import java.util.Optional;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.util.UriComponentsBuilder;

/** Sends old links to a District, an improvement or a resource on from the Codex to where it opens today. */
@Controller
class OldCityLinks {
    private final OldBuildings buildings;

    OldCityLinks(GameData game) {
        buildings = OldBuildings.of(game);
    }

    /** Not a permanent redirect: a browser would remember it, but the next version of the game can have another answer. */
    @GetMapping(path = {"/codex", "/codex/"}, params = "entry")
    String open(@RequestParam String entry) {
        return buildings.find(entry).map(Ref::key).map(OldCityLinks::addressOf)
                .or(() -> Optional.ofNullable(buildings.old().get(entry)).map(OldCityLinks::addressOf))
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
