package ewshop.web;

import ewshop.core.GameData;
import ewshop.core.Units;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class UnitsController {
    private final Units units;

    UnitsController(GameData game) {
        this.units = game.units().withoutSayingTwiceWhatEvolves();
    }

    /** Everything the units page shows: the table, one opened unit, comparisons and evolution paths. */
    @GetMapping("/api/game/units")
    Units units() {
        return units;
    }
}
