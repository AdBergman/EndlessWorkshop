package ewshop.domain.faction;

import ewshop.domain.faction.MinorFaction.Joining;
import java.util.List;
import java.util.Optional;

/** What every minor faction says alike, so that a page can say it once. Empty where one of them says something else. */
public record SameForAll(Optional<Joining> joining) {

    public static SameForAll of(List<MinorFaction> factions) {
        List<Joining> different = factions.stream().map(MinorFaction::joining).distinct().toList();
        return new SameForAll(different.size() == 1 ? Optional.of(different.getFirst()) : Optional.empty());
    }
}
