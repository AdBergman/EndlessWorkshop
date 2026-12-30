package ewshop.api;

import ewshop.application.codex.Codex;
import ewshop.application.codex.InTheFiles;
import ewshop.application.hint.Hints;
import ewshop.application.old.OldBuildings;
import ewshop.domain.GameData;
import ewshop.domain.Ref;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
class ThingController {
    private final Codex codex;
    private final Hints hints;
    private final OldBuildings oldBuildings;

    ThingController(GameData game, Codex codex, Hints hints) {
        this.codex = codex;
        this.hints = hints;
        this.oldBuildings = OldBuildings.of(game);
    }

    /** All that the Codex says about one thing. */
    @GetMapping("/api/game/things/{key}")
    EntryResponse entry(@PathVariable String key) {
        Optional<Ref> page = pageOf(key);
        return codex.find(key).or(() -> page.flatMap(today -> codex.find(today.key())))
                .map(entry -> EntryResponse.of(entry, page, codex))
                .orElseThrow(ThingController::isNotThere);
    }

    @GetMapping("/api/game/things/{key}/preview")
    HintResponse preview(@PathVariable String key) {
        Optional<Ref> page = pageOf(key);
        return hints.find(key).or(() -> page.flatMap(today -> hints.find(today.key())))
                .map(hint -> HintResponse.of(hint, page))
                .orElseThrow(ThingController::isNotThere);
    }

    /** For somebody who makes mods. No page asks for it before he does, and none offers it where there is nothing: {@link EntryResponse#inFiles()}. */
    @GetMapping("/api/game/things/{key}/files")
    InTheFiles inTheFiles(@PathVariable String key) {
        return codex.inTheFiles(key).orElseThrow(ThingController::isNotThere);
    }

    private Optional<Ref> pageOf(String key) {
        return oldBuildings.find(key).filter(today -> !today.key().equals(key));
    }

    private static ResponseStatusException isNotThere() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "The game data has nothing with this key.");
    }
}
