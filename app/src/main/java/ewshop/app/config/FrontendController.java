package ewshop.app.config;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.server.ResponseStatusException;

@Controller
public class FrontendController {

    @RequestMapping(value = {"", "/"})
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
}
