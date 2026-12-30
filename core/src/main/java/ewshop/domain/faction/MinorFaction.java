package ewshop.domain.faction;

import ewshop.domain.EffectLine;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import ewshop.domain.faction.WinningOver.Change;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import lombok.Builder;

/**
 * A faction that players meet in villages and can win over.
 *
 * @param temper   how it meets strangers
 * @param alliance what it gives to the empire it joins. Its two traits do the same, and only one of them can be had today: one entry
 * @param buildings what its people open
 */
@Builder
public record MinorFaction(Ref ref, Temper temper, List<Piece> introduction, List<Alliance> alliance, Elder elder, Joining joining,
                           List<UnitRow> units, List<HeroRow> heroes, List<BuildingRow> buildings, List<Population> populations,
                           List<Ref> quests) {

    /**
     * @param ref          the game's word for it: Peaceful or Hostile
     * @param says         what the game says about that, one line after the other
     * @param attacksFirst the hostile ones do, and the others never
     */
    public record Temper(Ref ref, List<List<Piece>> says, boolean attacksFirst) {}

    /** @param traits more than one only where the same effect has several names */
    public record Alliance(List<Ref> traits, List<EffectLine> effects) {}

    /**
     * What its Elder does in the Council: in a seat, and as a partner.
     *
     * @param comesWithIt each trait that a minor faction gives to the empire it joins brings the Elder too. If not, how to get him is not known
     */
    public record Elder(Ref ref, boolean comesWithIt, CouncilEffect asCouncilor, CouncilEffect asPartner) {}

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
     * @param changedBy each of them by itself. What a hero does for his army is not here, see {@link WinningOver#bribeSkills()}
     */
    public record Price(Way way, String amount, Ref currency, boolean eachTurn, Optional<Rise> rises, List<Change> changedBy) {}

    /** The ways that the game has a price for. */
    public enum Way {
        ASSIMILATION,
        BRIBE,
        COHABITATION,
        /** Of a village that was destroyed. It stands in {@link WinningOver}, because the file does not name it with the others. */
        REBUILDING;

        /** The word for it in answers. */
        @Override
        public String toString() {
            return name().toLowerCase(Locale.ROOT);
        }
    }
}
