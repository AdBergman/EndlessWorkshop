package ewshop.web;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonUnwrapped;
import ewshop.core.GameData;
import ewshop.core.OldTechnologies;
import ewshop.core.Technologies;
import ewshop.core.Technology;
import ewshop.core.codex.Codex;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class TechnologiesController {
    private final TechnologiesAnswer technologies;

    TechnologiesController(GameData game, Codex codex) {
        Technologies read = game.technologies();
        technologies = new TechnologiesAnswer(ThingWithFiles.all(read.technologies(), Technology::ref, codex), read);
    }

    record TechnologiesAnswer(List<ThingWithFiles<Technology>> technologies,
                              @JsonUnwrapped @JsonIgnoreProperties("technologies") Technologies others) {}

    /** Everything the technologies page shows: the table, one opened technology, comparisons and the plan. */
    @GetMapping("/api/game/technologies")
    TechnologiesAnswer technologies() {
        return technologies;
    }

    /** The names of technologies by the keys that are gone. The report of an old game still has them. */
    @GetMapping("/api/game/technologies/dropped")
    Map<String, String> dropped() {
        return OldTechnologies.namesOfDroppedKeys();
    }
}
