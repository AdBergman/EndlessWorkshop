package ewshop.domain.faction;

import ewshop.domain.EffectLine;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import java.math.BigDecimal;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import lombok.Builder;
import lombok.With;
import org.jspecify.annotations.Nullable;

/**
 * A faction that a player can choose, with everything that is only its own. Units, heroes, technologies and buildings are short rows here:
 * the rest stands on their own pages.
 *
 * @param affinity            its name, such as Coral Chorus
 * @param affinityEffects     what the affinity does for the whole empire: the sentences of the game, then the effects. Many of those the game hides
 * @param archetype           how it is meant to be played, in a word of the game such as Diplomats
 * @param howItPlays          the cards of the game that introduce it
 * @param traits              those that the game shows in the window of the empire
 * @param startsWith          the army of the first turn; the same unit can stand here twice
 * @param playedByTheComputer its character when no player has it
 * @param beforeTheStances    what the game says about the actions until the first stance; empty for a faction without stances
 * @param otherPowers         what else not every faction can do: the file has its text, and no price as for the actions
 * @param howProjectsArePaid  what the game says about paying for those of its actions that are projects; empty for a faction without any
 * @param highestLevel        how high the level can get for this faction that its actions grow with; empty when the file does not prove it
 * @param prices              what only this faction pays
 * @param terms               the words of the game's glossary whose text names this faction and no other
 * @param ownSeats            seats in the Council that only it has
 * @param buildings           those that no other faction has
 * @param sharedBuildings     those that others have too, and that its own technologies or its own people open
 * @param cannotHave          what more than half of the factions can have. Something with an own version under the same name is not here
 * @param versions            the faction that it is a version of, or its own versions
 */
@Builder
public record MajorFaction(Ref ref, String quote, List<Piece> introduction, List<Piece> summary, List<Piece> lore, String affinity,
                           List<EffectLine> affinityEffects, String difficulty, String archetype, List<Piece> archetypeText, String leader,
                           List<Card> howItPlays, List<Trait> traits, List<Ref> startsWith, List<Explained> playedByTheComputer,
                           List<Gauge> gauges, Optional<Card> beforeTheStances, List<Stance> stances, List<FactionAction> actions,
                           @With List<Power> otherPowers,
                           Optional<List<Piece>> howProjectsArePaid, Optional<Integer> highestLevel, List<PriceRule> prices,
                           List<Explained> terms, List<Seat> ownSeats, List<UnitRow> units, List<HeroRow> heroes,
                           List<TechnologyRow> technologies, List<BuildingRow> buildings, List<BuildingRow> sharedBuildings, CannotHave cannotHave,
                           List<Population> populations, Story story, List<Version> versions) {

    public record Card(String title, List<Piece> text) {}

    public record Explained(Ref ref, Optional<List<Piece>> text) {}

    /** @param from what gives it, such as a technology; empty for what the faction can do from the start */
    public record Power(Ref ref, Optional<List<Piece>> text, List<Ref> from) {}

    /**
     * @param gives    what it hands over that has a page, such as a technology. With no text, line and gift, what it does is not known
     * @param statuses those that its lines name, with what they do in a battle
     */
    public record Trait(Ref ref, Optional<List<Piece>> text, List<EffectLine> effects, List<Ref> gives, List<Status> statuses) {}

    public record Status(Ref ref, List<EffectLine> effects) {}

    /**
     * @param unit of what its steps count, such as Territories. Null when the game file has no word for it
     * @param lost what the game says when the empire falls below a step; empty when it says nothing
     */
    public record Gauge(String name, Optional<List<Piece>> text, @Nullable String unit, Optional<List<Piece>> lost, List<Step> steps) {}

    /**
     * @param text      a whole sentence with the thing, the amount and the currency
     * @param rises     the numbers of the sentence, for a price that is higher each time
     * @param changedBy what this faction can have that makes it higher or lower
     */
    public record PriceRule(String text, Optional<Rise> rises, List<PriceChange> changedBy) {}

    /** @param amount below 0 when it lowers the price. Null when it is not one number: then the game file does not say how much */
    public record PriceChange(Ref by, How how, @Nullable BigDecimal amount) {}

    /** How an amount changes a price. */
    public enum How {
        ADD,
        /** -0.25 is 25% less. */
        SHARE,
        TIMES,
        OTHER;

        /** The word for it in answers and in the export. */
        @Override
        public String toString() {
            return name().toLowerCase(Locale.ROOT);
        }
    }

    /** @param text who can have it and when it opens */
    public record Seat(String name, String text) {}

    /**
     * @param count           of the technologies and the buildings
     * @param openedByPeoples buildings that only other peoples open. They stay closed because those do not live with this faction, so they are
     *                        one reason and not in the count
     */
    public record CannotHave(int count, List<Ref> technologies, List<Ref> buildings, List<Ref> openedByPeoples) {
        public CannotHave(List<Ref> technologies, List<Ref> buildings, List<Ref> openedByPeoples) {
            this(technologies.size() + buildings.size(), technologies, buildings, openedByPeoples);
        }
    }

    /**
     * @param isTheOriginal this faction is a version of that one, and not the other way round
     * @param onlyThere     traits that only the other one has
     * @param onlyHere      traits that only this one has
     * @param units         what is different in the units; only beside the original, where the page compares them
     */
    public record Version(Ref faction, boolean isTheOriginal, List<Ref> onlyThere, List<Ref> onlyHere, Optional<UnitsCompared> units) {}
}
