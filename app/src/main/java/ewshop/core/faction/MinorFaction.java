package ewshop.core.faction;

import ewshop.core.Building.Army;
import ewshop.core.Cost;
import ewshop.core.EffectLine;
import ewshop.core.Piece;
import ewshop.core.Ref;
import ewshop.core.faction.WinningOver.Change;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import lombok.Builder;

/**
 * A faction that players meet in villages and can win over.
 *
 * @param temper   the game's word for how it meets strangers: Peaceful or Hostile, and what the game says about it
 * @param alliance what it gives to the empire it joins. Its two traits do the same, and only one of them can be had today: one entry
 * @param elder    its Elder, with what he or she does as a councilor and as a partner
 */
@Builder
public record MinorFaction(Ref ref, Ref temper, List<Piece> temperText, List<Piece> introduction, List<Alliance> alliance, Elder elder,
                           Joining joining, List<UnitRow> units, List<HeroRow> heroes, List<Opened> buildings,
                           List<Population> populations, List<Ref> quests) {

    /**
     * A {@link BuildingRow} with its price: it is the first question about a building that a people opens.
     *
     * @param costs all of them are paid
     */
    public record Opened(Ref ref, Optional<Integer> era, List<Cost> costs, List<EffectLine> effects, List<Army> givesUnits) {}

    /** @param traits more than one only where the same effect has several names */
    public record Alliance(List<Ref> traits, List<EffectLine> effects) {}

    public record Elder(Ref ref, List<CouncilEffect> councilEffects) {}

    public record CouncilEffect(Ref ref, List<EffectLine> effects) {}

    /**
     * @param prices        of the ways that a player has today. What the game forbids to every faction is not here
     * @param populationFor the factions in whose Cities its people can live. That is not who can win it over
     * @param closedBy      the traits that keep its people out
     */
    public record Joining(List<Price> prices, List<Ref> populationFor, List<Ref> closedBy) {}

    /**
     * @param amount    a number, or the rule for it in words
     * @param eachTurn  it is paid every turn, not once
     * @param rises     the same rule in numbers
     * @param changedBy each of them by itself. What a hero does for his army is not here
     */
    public record Price(Way way, String amount, Ref currency, boolean eachTurn, Optional<Rise> rises, List<Change> changedBy) {}

    /** The three ways that the game has a price for. */
    public enum Way {
        ASSIMILATION,
        BRIBE,
        COHABITATION;

        /** The word for it in answers. */
        @Override
        public String toString() {
            return name().toLowerCase(Locale.ROOT);
        }
    }
}
