package ewshop.core.faction;

import ewshop.core.EffectLine;
import ewshop.core.Piece;
import ewshop.core.Ref;
import java.util.List;
import java.util.Optional;
import lombok.Builder;

/**
 * A faction that a player can choose, with everything that is only its own. Units, heroes, technologies and buildings are short rows here:
 * the rest stands on their own pages.
 *
 * @param affinity            its name, such as Coral Chorus
 * @param archetype           how it is meant to be played, in a word of the game such as Diplomats
 * @param howItPlays          the cards of the game that introduce it
 * @param traits              those that the game shows in the window of the empire
 * @param startsWith          the army of the first turn; the same unit can stand here twice
 * @param playedByTheComputer its character when no player has it
 * @param prices              what only this faction pays
 * @param terms               the words of the game's glossary whose text names this faction and no other
 * @param ownSeats            seats in the Council that only it has
 * @param cannotHave          what more than half of the factions can have. Something with an own version under the same name is not here
 * @param versions            the faction that it is a version of, or its own versions
 */
@Builder
public record MajorFaction(Ref ref, String quote, List<Piece> introduction, List<Piece> summary, List<Piece> lore, String affinity,
                           String difficulty, String archetype, List<Piece> archetypeText, String leader, List<Card> howItPlays,
                           List<Trait> traits, List<Ref> startsWith, List<Explained> playedByTheComputer, List<Gauge> gauges,
                           List<Stance> stances, List<FactionAction> actions, List<PriceRule> prices, List<Explained> terms, List<Seat> ownSeats,
                           List<UnitRow> units, List<HeroRow> heroes, List<TechnologyRow> technologies, List<BuildingRow> buildings,
                           CannotHave cannotHave, List<Population> populations, Story story, List<Version> versions) {

    public record Card(String title, List<Piece> text) {}

    public record Explained(Ref ref, Optional<List<Piece>> text) {}

    /** @param gives what it hands over that has a page, such as a technology. With no text, line and gift the game does not explain the trait */
    public record Trait(Ref ref, Optional<List<Piece>> text, List<EffectLine> effects, List<Ref> gives) {}

    public record Gauge(String name, Optional<List<Piece>> text, List<Step> steps) {}

    /**
     * @param text      a whole sentence with the thing, the amount and the currency
     * @param changedBy what makes it higher or lower
     */
    public record PriceRule(String text, List<Ref> changedBy) {}

    /** @param text who can have it and when it opens */
    public record Seat(String name, String text) {}

    public record CannotHave(int count, List<Ref> technologies, List<Ref> buildings) {
        public CannotHave(List<Ref> technologies, List<Ref> buildings) {
            this(technologies.size() + buildings.size(), technologies, buildings);
        }
    }

    /**
     * @param isTheOriginal this faction is a version of that one, and not the other way round
     * @param onlyThere     traits that only the other one has
     * @param onlyHere      traits that only this one has
     */
    public record Version(Ref faction, boolean isTheOriginal, List<Ref> onlyThere, List<Ref> onlyHere) {}
}
