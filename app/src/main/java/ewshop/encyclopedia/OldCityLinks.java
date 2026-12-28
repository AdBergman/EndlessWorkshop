package ewshop.encyclopedia;

import static java.util.stream.Collectors.toSet;
import static java.util.stream.Collectors.toUnmodifiableMap;

import ewshop.core.Building;
import ewshop.core.Cities;
import ewshop.core.District.Level;
import ewshop.core.GameData;
import ewshop.core.OldBuilding;
import ewshop.core.Ref;
import ewshop.core.Resource;
import ewshop.core.Resource.Extractor;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Stream;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.util.UriComponentsBuilder;

/** Sends old links to a District, an improvement or a resource on from the Codex to where it opens today. */
@Controller
class OldCityLinks {
    private final Map<String, String> addresses;

    OldCityLinks(GameData game) {
        Cities cities = game.cities();
        Set<String> pages = Stream.of(
                cities.buildings().stream().map(Building::ref),
                cities.resources().stream().map(Resource::ref),
                cities.resources().stream().flatMap(resource -> resource.extractor().stream()).map(Extractor::ref))
                .flatMap(refs -> refs).map(Ref::key).collect(toSet());
        Set<String> names = Stream.concat(
                cities.buildings().stream().map(building -> building.ref().name()),
                cities.districts().stream().flatMap(district -> district.levels().stream()).map(Level::name).filter(Objects::nonNull))
                .collect(toSet());
        addresses = Stream.concat(
                pages.stream().map(key -> Map.entry(key, addressOf(key))),
                game.oldBuildings().stream().map(old -> Map.entry(old.key(), addressOf(old, pages, names))))
                .collect(toUnmodifiableMap(Map.Entry::getKey, Map.Entry::getValue, (first, _) -> first));
    }

    /**
     * What has no page is searched for by its name, if anything still has that name: the game dropped many copies for one faction. For the
     * rest the page says that it is gone.
     */
    private static String addressOf(OldBuilding old, Set<String> pages, Set<String> names) {
        if (pages.contains(old.firstLevel())) {
            return addressOf(old.firstLevel());
        }
        var list = UriComponentsBuilder.fromPath("/cities")
                .queryParamIfPresent("view", old.isDistrict() ? Optional.of("districts") : Optional.empty());
        boolean isKnown = names.contains(old.name());
        return list.queryParam(isKnown ? "q" : "open", "{value}").encode().buildAndExpand(isKnown ? old.name() : old.key()).toUriString();
    }

    /** The page finds the list by the key. */
    private static String addressOf(String key) {
        return UriComponentsBuilder.fromPath("/cities").queryParam("open", "{key}").encode().buildAndExpand(key).toUriString();
    }

    /** Not a permanent redirect: a browser would remember it, but the next version of the game can have another answer. */
    @GetMapping(path = {"/codex", "/codex/"}, params = "entry")
    String open(@RequestParam String entry) {
        return addresses.containsKey(entry) ? "redirect:" + addresses.get(entry) : "forward:/codex.html";
    }
}
