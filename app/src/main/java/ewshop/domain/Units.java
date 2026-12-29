package ewshop.domain;

import java.util.List;
import org.jspecify.annotations.Nullable;

/**
 * @param classes   the class of every one of these units, once
 * @param abilities every ability of these units, once: many units share one
 * @param criticalDamagePercent what a critical hit deals, in percent of the most damage that the unit can do; null when not known
 * @param veterancy what every unit gains with each level, from level 1. Heroes have levels of their own. Null when not known
 * @param fight     the rules of a battle that hold for every unit
 */
public record Units(List<Unit> units, List<UnitClass> classes, List<Ability> abilities, @Nullable Integer criticalDamagePercent,
                    @Nullable List<VeterancyLevel> veterancy, Fight fight) {

    /** What a unit evolves from stands in a field of its own, and nobody shows it a second time as a way to get the unit. */
    public Units withoutSayingTwiceWhatEvolves() {
        return new Units(units.stream().map(unit -> unit.toBuilder().sources(unit.sources().stream()
                .filter(source -> source.way() != Source.Way.EVOLUTION).toList()).build()).toList(), classes, abilities, criticalDamagePercent,
                veterancy, fight);
    }
}
