package ewshop.domain.faction;

import ewshop.domain.EffectLine;
import ewshop.domain.faction.MinorFaction.Joining;
import java.util.List;
import java.util.Optional;
import java.util.function.Function;

/**
 * What every minor faction says alike, so that a page can say it once. Empty where one of them says something else.
 *
 * @param asPartner what an Elder does as a partner. Its name is another one for each
 */
public record SameForAll(Optional<Joining> joining, Optional<List<EffectLine>> asPartner) {

    public static SameForAll of(List<MinorFaction> factions) {
        return new SameForAll(same(factions, MinorFaction::joining), same(factions, faction -> faction.elder().asPartner().effects()));
    }

    private static <T> Optional<T> same(List<MinorFaction> factions, Function<MinorFaction, T> part) {
        List<T> different = factions.stream().map(part).distinct().toList();
        return different.size() == 1 ? Optional.of(different.getFirst()) : Optional.empty();
    }
}
