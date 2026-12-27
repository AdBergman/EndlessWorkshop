package ewshop.web;

import ewshop.core.EffectLine;
import ewshop.core.GameData;
import ewshop.core.Piece;
import ewshop.core.Ref;
import ewshop.core.Thing;
import ewshop.core.Things;
import java.util.List;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
class ThingController {
    private static final int LINES_IN_A_TOOLTIP = 6;

    private final Things things;

    ThingController(GameData game) {
        this.things = game.things();
    }

    record Preview(Ref ref, Optional<Ref> faction, Optional<List<Piece>> text, List<EffectLine> effects) {
        static Preview of(Thing thing) {
            List<EffectLine> first = thing.effects().stream().limit(LINES_IN_A_TOOLTIP).toList();
            return new Preview(thing.ref(), thing.faction(), thing.text(), EffectLine.withoutHeadingAtTheEnd(first));
        }
    }

    @GetMapping("/api/game/things/{key}/preview")
    Preview preview(@PathVariable String key) {
        return things.find(key).map(Preview::of)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "The game data has nothing with this key."));
    }
}
