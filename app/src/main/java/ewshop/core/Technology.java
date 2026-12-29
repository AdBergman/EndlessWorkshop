package ewshop.core;

import java.util.List;
import java.util.Optional;
import lombok.Builder;

/**
 * @param era         the Era in which it can be researched; empty when it comes from a quest
 * @param field       the part of the research screen that it stands in, as the game calls it, such as Economy
 * @param onlyFor     the factions of the game that can have it; an empty list means all of them. Two factions can have a technology of the
 *                    same name each, with other effects
 * @param priceList   the number of its list in {@link Technologies#priceLists}; empty when it is never researched, but given by a quest, and
 *                    when the game file does not know its price
 * @param lowestPrice the least Science that a player pays for it; empty without an Era or a price list
 * @param makesResearchCheaper the technology itself or what it opens, where research costs less with it. No price here counts that in
 * @param effects     what else it does; an unlock or a gift has a line here only if the game has a sentence for it
 * @param excludes    a player who has one of these can no longer research it
 * @param sources     the ways to get it beside research
 */
@Builder
public record Technology(Ref ref, Optional<Integer> era, String field, List<Ref> onlyFor, Optional<Integer> priceList,
                         Optional<Integer> lowestPrice, List<Unlock> unlocks, List<Gift> gives, List<Ref> makesResearchCheaper,
                         List<EffectLine> effects, List<Ref> requires, List<Ref> excludes, List<Source> sources, Optional<List<Piece>> lore) {

    /** @param faction its key */
    public boolean isFor(String faction) {
        return onlyFor.isEmpty() || onlyFor.stream().anyMatch(one -> one.key().equals(faction));
    }
}
