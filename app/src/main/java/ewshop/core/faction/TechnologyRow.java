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
 * @param era       empty when it does not come with an Era, but from a quest for example
 * @param opens     what it lets the empire build or do that has a page
 * @param gives     what comes with it at once
 * @param forOthers another technology of the same name, for other factions. Where there are two, the one that more of them have
 */
public record TechnologyRow(Ref ref, Optional<Integer> era, List<Ref> opens, List<Gift> gives, List<EffectLine> effects,
                            Optional<ForOthers> forOthers) {

    /**
     * @param factions how many have it
     * @param same     it opens, gives and does the same, so that at most the Era is different
     */
    public record ForOthers(int factions, Optional<Integer> era, boolean same) {}

    /** Those that no other faction can have, in the order of their Eras. */
    public static List<TechnologyRow> of(Ref faction, List<Technology> technologies) {
        return technologies.stream().filter(technology -> technology.onlyFor().equals(List.of(faction)))
                .map(technology -> of(technology, technologies))
                .sorted(Comparator.comparing((TechnologyRow row) -> row.era.orElse(0)).thenComparing(TechnologyRow::ref, Ref.BY_NAME)).toList();
    }

    private static TechnologyRow of(Technology technology, List<Technology> all) {
        Optional<ForOthers> forOthers = all.stream().filter(other -> other.ref().name().equals(technology.ref().name()) && !other.equals(technology))
                .max(Comparator.comparing(other -> other.onlyFor().size()))
                .map(other -> new ForOthers(other.onlyFor().size(), other.era(), doesTheSame(technology, other)));
        return new TechnologyRow(technology.ref(), technology.era(), opens(technology), technology.gives(), technology.effects(), forOthers);
    }

    private static boolean doesTheSame(Technology one, Technology other) {
        return one.unlocks().equals(other.unlocks()) && one.gives().equals(other.gives()) && one.effects().equals(other.effects());
    }

    private static List<Ref> opens(Technology technology) {
        return technology.unlocks().stream().flatMap(unlock -> unlock.thing().stream()).toList();
    }
}
