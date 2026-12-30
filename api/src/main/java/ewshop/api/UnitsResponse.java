package ewshop.api;

import ewshop.application.codex.Codex;
import ewshop.domain.Ability;
import ewshop.domain.Fight;
import ewshop.domain.UnitClass;
import ewshop.domain.Units;
import ewshop.domain.VeterancyLevel;
import java.util.List;
import org.jspecify.annotations.Nullable;

/** Everything the units page shows: the table, one opened unit, comparisons and evolution paths. The fields are those of {@link Units}. */
record UnitsResponse(List<UnitResponse> units, List<UnitClass> classes, List<Ability> abilities, @Nullable Integer criticalDamagePercent,
                     @Nullable List<VeterancyLevel> veterancy, Fight fight) {

    static UnitsResponse of(Units units, Codex codex) {
        return new UnitsResponse(units.units().stream().map(unit -> UnitResponse.of(unit, codex)).toList(), units.classes(), units.abilities(),
                units.criticalDamagePercent(), units.veterancy(), units.fight());
    }
}
