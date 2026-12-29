package ewshop.domain.faction;

import ewshop.domain.Ref;
import ewshop.domain.Unit;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import org.jspecify.annotations.Nullable;

/** What the page of a faction says about a unit. The fields are those of {@link Unit}. */
public record UnitRow(Ref ref, Ref unitClass, int tier, Optional<Ref> evolvesFrom, @Nullable Integer health, boolean fromTheStart,
                      Optional<Integer> era) {

    static UnitRow of(Unit unit) {
        return new UnitRow(unit.ref(), unit.unitClass(), unit.tier(), unit.evolvesFrom(), unit.combat() == null ? null : unit.combat().health(),
                unit.fromTheStart(), unit.era());
    }

    /** The first forms first. */
    public static List<UnitRow> of(Ref faction, List<Unit> units) {
        return units.stream().filter(unit -> unit.faction().equals(Optional.of(faction))).map(UnitRow::of)
                .sorted(Comparator.comparing(UnitRow::tier).thenComparing(UnitRow::ref, Ref.BY_NAME)).toList();
    }
}
