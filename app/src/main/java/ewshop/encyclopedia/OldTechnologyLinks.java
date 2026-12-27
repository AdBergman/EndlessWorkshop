package ewshop.encyclopedia;

import ewshop.core.GameData;
import ewshop.core.OldTechnologies;
import ewshop.core.Ref;
import java.net.URI;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.util.UriComponentsBuilder;

/**
 * Sends old links to one technology on to where it opens today. The site's tree copied them as {@code ?faction=kin&tech=civil_order}, its
 * pages for search engines wrote {@code civil-order}, and a key worked too. Every other address of the page is left alone.
 */
@Controller
@ConditionalOnProperty("ewshop.old-technology-links")
class OldTechnologyLinks {
    private final OldTechnologies technologies;

    OldTechnologyLinks(GameData game) {
        this.technologies = OldTechnologies.of(game);
    }

    /** Not a permanent redirect: a browser would remember it, but the next version of the game can have another answer. */
    @GetMapping(path = {"/tech", "/tech/"}, params = {"tech", "tech!=", "!share"})
    ResponseEntity<Void> open(@RequestParam String tech, @RequestParam(defaultValue = "") String faction) {
        var address = UriComponentsBuilder.fromPath("/tech").queryParamIfPresent("faction", technologies.faction(faction).map(Ref::key));
        URI target = technologies.find(faction, tech)
                .map(found -> address.queryParam("open", "{key}").encode().buildAndExpand(found.ref().key()))
                .orElseGet(() -> address.queryParam("q", "{name}").encode().buildAndExpand(nameOf(tech))).toUri();
        return ResponseEntity.status(HttpStatus.FOUND).location(target).build();
    }

    /** What to search for. Links have an underscore or a hyphen for a space. */
    private static String nameOf(String tech) {
        return OldTechnologies.nameOfDroppedKey(tech).orElseGet(() -> tech.replaceAll("[_-]+", " ").strip());
    }
}
