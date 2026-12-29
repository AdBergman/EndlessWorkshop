package ewshop.web;

import static java.util.Map.entry;

import jakarta.servlet.http.HttpServletRequest;
import java.net.URI;
import java.util.Map;
import java.util.Optional;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.servlet.resource.NoResourceFoundException;

/**
 * The site had an encyclopedia for search engines, first at {@code /units/archer} and then at {@code /encyclopedia/units/archer}, and those
 * links stay out there. Each leads in one step to where its thing opens today.
 */
@Controller
class OldEncyclopediaLinks {
    private static final String CODEX = "/codex";
    /** Where its lists are today. The bonuses are in several. The same as in {@code App.tsx} for the old Codex. */
    private static final Map<String, String> LISTS = Map.ofEntries(
            entry("abilities", "/codex?view=effects&kind=ability"), entry("actions", "/codex?kind=action"),
            entry("counciloreffects", "/codex?kind=councilorEffect"), entry("councilors", "/codex?kind=notable"),
            entry("diplomatictreaties", "/factions?view=treaties"), entry("districts", "/cities?view=districts"),
            entry("equipment", "/heroes?view=equipment"), entry("extractors", "/cities?view=resources"), entry("factions", "/factions"),
            entry("heroes", "/heroes"), entry("improvements", "/cities"), entry("minorfactions", "/factions?view=minor"),
            entry("naturalwonders", "/codex?kind=pointOfInterest"), entry("partnereffects", "/codex?kind=partnerEffect"),
            entry("populations", "/codex?kind=population"), entry("quests", "/quests"), entry("resources", "/cities?view=resources"),
            entry("tech", "/tech"), entry("traits", "/codex?kind=trait"), entry("units", "/units"),
            entry("victoryconditions", "/codex?view=winning"), entry("victorypaths", "/codex?view=winning"));

    private final Addresses addresses;

    OldEncyclopediaLinks(Addresses addresses) {
        this.addresses = addresses;
    }

    /** For good, says the status to a search engine. A browser asks again each time, for the next version of the game can have another answer. */
    @GetMapping({"/encyclopedia", "/encyclopedia/{*address}", "/{list:abilities|heroes|tech|units}/{name}", "/{list:abilities|heroes|tech|units}/{name}/"})
    ResponseEntity<Void> open(HttpServletRequest request) throws NoResourceFoundException {
        String address = request.getRequestURI().replaceFirst("^/(encyclopedia(/|$))?", "").replaceFirst("/$", "");
        URI today = whereItOpens(address).map(URI::create)
                .orElseThrow(() -> new NoResourceFoundException(HttpMethod.valueOf(request.getMethod()), request.getRequestURI(), address));
        return ResponseEntity.status(HttpStatus.MOVED_PERMANENTLY).location(today).cacheControl(CacheControl.noCache()).build();
    }

    private Optional<String> whereItOpens(String address) {
        if (address.contains("/")) {
            return addresses.thingAt(address).map(addresses::of);
        }
        return Optional.of(LISTS.getOrDefault(address, CODEX)).filter(_ -> address.isEmpty() || addresses.wasAList(address));
    }
}
