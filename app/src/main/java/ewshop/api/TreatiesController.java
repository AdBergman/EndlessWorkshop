package ewshop.api;

import ewshop.application.codex.Codex;
import ewshop.domain.GameData;
import ewshop.domain.Treaties;
import ewshop.domain.Treaty;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class TreatiesController {
    private final TreatiesAnswer treaties;

    TreatiesController(GameData game, Codex codex) {
        Treaties read = game.treaties();
        treaties = new TreatiesAnswer(ThingWithFiles.all(read.all(), Treaty::ref, codex), read.discounts(), read.lowestOpinion(), read.highestOpinion());
    }

    record TreatiesAnswer(List<ThingWithFiles<Treaty>> treaties, List<Treaty.Discount> discounts, int lowestOpinion, int highestOpinion) {}

    /** Everything that the table of treaties shows. */
    @GetMapping("/api/game/treaties")
    TreatiesAnswer treaties() {
        return treaties;
    }
}
