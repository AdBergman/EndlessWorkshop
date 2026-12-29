package ewshop.web;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonUnwrapped;
import ewshop.core.GameData;
import ewshop.core.Unit;
import ewshop.core.Units;
import ewshop.core.codex.Codex;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class UnitsController {
    private final UnitsAnswer units;

    UnitsController(GameData game, Codex codex) {
        Units read = game.units().withoutSayingTwiceWhatEvolves();
        units = new UnitsAnswer(ThingWithFiles.all(read.units(), Unit::ref, codex), read);
    }

    record UnitsAnswer(List<ThingWithFiles<Unit>> units, @JsonUnwrapped @JsonIgnoreProperties("units") Units others) {}

    /** Everything the units page shows: the table, one opened unit, comparisons and evolution paths. */
    @GetMapping("/api/game/units")
    UnitsAnswer units() {
        return units;
    }
}
