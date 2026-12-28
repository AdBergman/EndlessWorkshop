package ewshop.core.faction;

import ewshop.core.EffectLine;
import ewshop.core.Gift;
import ewshop.core.Ref;
import ewshop.core.Technology;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

/**
 * What the page of a faction says about a technology that no other faction has.
 *
 * @param era   empty when it does not come with an Era, but from a quest for example
 * @param opens what it lets the empire build or do that has a page
 * @param gives what comes with it at once
 */
public record TechnologyRow(Ref ref, Optional<Integer> era, List<Ref> opens, List<Gift> gives, List<EffectLine> effects) {

    /** Those that no other faction can have, in the order of their Eras. */
    public static List<TechnologyRow> of(Ref faction, List<Technology> technologies) {
        return technologies.stream().filter(technology -> technology.onlyFor().equals(List.of(faction))).map(TechnologyRow::of)
                .sorted(Comparator.comparing((TechnologyRow row) -> row.era.orElse(0)).thenComparing(TechnologyRow::ref, Ref.BY_NAME)).toList();
    }

    private static TechnologyRow of(Technology technology) {
        List<Ref> opens = technology.unlocks().stream().flatMap(unlock -> unlock.thing().stream()).toList();
        return new TechnologyRow(technology.ref(), technology.era(), opens, technology.gives(), technology.effects());
    }
}
