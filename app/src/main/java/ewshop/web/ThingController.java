package ewshop.web;

import ewshop.core.EffectLine;
import ewshop.core.GameData;
import ewshop.core.OldBuildings;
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
    private final OldBuildings oldBuildings;

    ThingController(GameData game) {
        this.things = game.things();
        this.oldBuildings = OldBuildings.of(game);
    }

    /** @param page what opens in its place, for a higher level of a District and for the key of an old link */
    record Preview(Ref ref, Optional<Ref> page, Optional<Ref> faction, Optional<List<Piece>> text, List<EffectLine> effects,
                   Optional<List<EffectLine>> never) {
        static Preview of(Thing thing, Optional<Ref> page) {
            List<EffectLine> first = thing.effects().stream().limit(LINES_IN_A_TOOLTIP).toList();
            return new Preview(thing.ref(), page, thing.faction(), thing.text(), EffectLine.withoutHeadingAtTheEnd(first), thing.neverHappens());
        }
    }

    @GetMapping("/api/game/things/{key}/preview")
    Preview preview(@PathVariable String key) {
        Optional<Ref> page = oldBuildings.find(key).filter(today -> !today.key().equals(key));
        return things.find(key).or(() -> page.flatMap(today -> things.find(today.key()))).map(thing -> Preview.of(thing, page))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "The game data has nothing with this key."));
    }
}
