package ewshop.app.config;

import ewshop.app.seo.storage.SeoOutputLocator;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.server.ResponseStatusException;

import java.util.regex.Pattern;

@Controller
public class FrontendController {

    private static final Pattern SEO_ROUTE_SEGMENT_PATTERN = Pattern.compile("[a-z][a-z0-9-]*");

    private final SeoOutputLocator seoOutputLocator;

    public FrontendController(SeoOutputLocator seoOutputLocator) {
        this.seoOutputLocator = seoOutputLocator;
    }

    @RequestMapping(value = {"", "/", "/admin/import", "/admin/import/"})
    public String forwardIndexDocument() {
        return "forward:/index.html";
    }

    @RequestMapping(value = {
            "/{page:factions|tech|units|heroes|cities|summary|codex|quests|mods|info}",
            "/{page:factions|tech|units|heroes|cities|summary|codex|quests|mods|info}/"
    })
    public String forwardStaticEntryDocument(@PathVariable String page) {
        return switch (page) {
            case "factions" -> "forward:/factions.html";
            case "tech" -> "forward:/tech.html";
            case "units" -> "forward:/units.html";
            case "heroes" -> "forward:/heroes.html";
            case "cities" -> "forward:/cities.html";
            case "summary" -> "forward:/summary.html";
            case "codex" -> "forward:/codex.html";
            case "quests" -> "forward:/quests.html";
            case "mods" -> "forward:/mods.html";
            case "info" -> "forward:/info.html";
            default -> throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        };
    }

    /** The page itself says when there is no such faction. */
    @RequestMapping(value = {"/factions/{key}", "/factions/{key}/"})
    public String forwardFactionDocument() {
        return "forward:/factions.html";
    }

    @RequestMapping(value = "/quests/**")
    public String forwardQuestDeepLinkDocument() {
        return "forward:/quests.html";
    }

    @RequestMapping(value = "/encyclopedia")
    public String forwardGeneratedEncyclopediaIndex() {
        if (seoOutputLocator.hasGeneratedIndex("encyclopedia")) {
            return "forward:" + seoOutputLocator.getGeneratedForwardPath("encyclopedia");
        }

        throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }

    @RequestMapping(value = "/encyclopedia/{page:[a-z][a-z0-9-]*}")
    public String forwardGeneratedEncyclopediaCategory(@PathVariable String page) {
        validateSeoRouteSegment(page);

        if (seoOutputLocator.hasGeneratedEncyclopediaCategory(page)) {
            return "forward:" + seoOutputLocator.getGeneratedCategoryForwardPath(page);
        }

        throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }

    @RequestMapping(value = "/encyclopedia/{page:[a-z][a-z0-9-]*}/{entryKey:[a-z0-9-]+}")
    public String forwardFeaturedEntityDocument(@PathVariable String page, @PathVariable String entryKey) {
        validateSeoRouteSegment(page);
        validateSeoRouteSegment(entryKey);

        if (seoOutputLocator.hasGeneratedFeaturedEntity(page, entryKey)) {
            return "forward:" + seoOutputLocator.getGeneratedForwardPath(page, entryKey);
        }

        throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }

    @RequestMapping(value = "/encyclopedia/{page:[a-z][a-z0-9-]*}/{slug:[a-z0-9-]+}/{entryKeySlug:[a-z0-9-]+}")
    public String forwardFeaturedEntityVariantDocument(
            @PathVariable String page,
            @PathVariable String slug,
            @PathVariable String entryKeySlug
    ) {
        validateSeoRouteSegment(page);
        validateSeoRouteSegment(slug);
        validateSeoRouteSegment(entryKeySlug);

        if (seoOutputLocator.hasGeneratedFeaturedEntity(page, slug, entryKeySlug)) {
            return "forward:" + seoOutputLocator.getGeneratedForwardPath(page, slug, entryKeySlug);
        }

        throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }

    private static void validateSeoRouteSegment(String value) {
        if (!SEO_ROUTE_SEGMENT_PATTERN.matcher(value).matches()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
    }
}
