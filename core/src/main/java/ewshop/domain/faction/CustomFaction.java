package ewshop.domain.faction;

import ewshop.domain.CamelCase;
import ewshop.domain.EffectLine;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import ewshop.domain.faction.MajorFaction.Trait;
import java.util.List;
import java.util.Optional;

/**
 * What a player can put a faction together from, and what each part costs. An affinity is named after the faction that has it.
 *
 * @param points          that a faction may cost
 * @param affinities      by name; a player takes one
 * @param rosters         of Units, by the name of their faction
 * @param battleAffinities by the name of their faction; those that a quest gives come last
 * @param peoples         that its Cities can begin with: those of the factions that a player can choose come first, each by name
 * @param leaders         that can stand for it, by name
 * @param noQuests        what the game says about the quests of such a faction; empty when it says nothing
 * @param groups          of traits, in the order of the game
 * @param forTheComputer  traits that say how the computer plays the faction, by name
 */
public record CustomFaction(int points, List<Affinity> affinities, List<Roster> rosters, List<BattleAffinity> battleAffinities,
                            List<People> peoples, List<Leader> leaders, Optional<List<Piece>> noQuests, List<Group> groups, List<Ref> forTheComputer) {

    /**
     * @param effects all that it does for the whole empire, as on the page of its faction
     * @param brings  traits that come with it, and that nobody has to pay for
     * @param opens   what only this affinity has, or a few, by kind and name. What others have in another version under the same name is not here
     * @param closes  what a player with it goes without, by kind and name, also without another version under the same name
     * @param remark  what its sentences promise and only a trait does that has to be bought
     */
    public record Affinity(Ref faction, int points, Optional<List<Piece>> text, List<EffectLine> effects, List<Ref> brings, List<Ref> opens,
                           List<Lost> closes, Optional<List<Piece>> remark) {}

    /**
     * What an affinity closes. A name alone does not tell what a player goes without, so an effect of an Era says what it does.
     *
     * @param era     only for an effect of an Era, in which it comes
     * @param effects only for an effect of an Era
     * @param unless  traits that open another way to it; empty when it is closed for good
     * @param instead what still leads to the same relation with another empire, for a treaty
     */
    public record Lost(Ref thing, Optional<Integer> era, List<EffectLine> effects, List<Ref> unless, List<Instead> instead) {}

    /** @param words when that is possible, in a sentence of the game file */
    public record Instead(Ref treaty, String words) {}

    /**
     * @param faction whose Units they are
     * @param onlyFor the only affinity that can have them; empty when it does not matter
     * @param notFor  the affinities that cannot
     */
    public record Roster(Ref ref, Ref faction, int points, List<Ref> onlyFor, List<Ref> notFor) {}

    /** @param faction that begins with it; empty for one that a quest gives. The game file does not say whether a player can choose that */
    public record BattleAffinity(Trait trait, Optional<Ref> faction, int points) {}

    /** @param faction major or minor, that begins with it */
    public record People(Ref ref, Optional<Ref> faction, int points, List<EffectLine> effects) {}

    /**
     * The game file has no price and no effect for one.
     *
     * @param faction that has it as its own
     */
    public record Leader(String name, Optional<Ref> faction) {}

    /**
     * @param title   in the words of the game, such as Defense
     * @param faction that the game made them for; empty for those of no faction
     */
    public record Group(String title, Optional<Ref> faction, List<Choice> traits) {}

    /**
     * A trait with its price.
     *
     * @param points          below 0 when it gives points back
     * @param factions        those of the game that begin with it
     * @param notWith         other traits that cannot go with it
     * @param notWithAffinity affinities that cannot
     * @param onlyWith        the only affinity that can have it; empty for any
     * @param closes          what nobody with this trait can build, research or sign for the whole game. What comes back in another version
     *                        under the same name is not here
     * @param onlySaid        what the game's lines say that it closes, and nothing in the game file does
     * @param technology      what the technology that it gives brings, and no line of the trait says
     */
    public record Choice(Trait trait, int points, List<Ref> factions, List<Ref> notWith, List<ShutOut> notWithAffinity, List<Ref> onlyWith,
                         List<Closed> closes, List<OnlySaid> onlySaid, Optional<Brings> technology) {}

    /** @param onlyFor the factions that could have it at all; empty for most of them or all */
    public record Closed(Ref thing, List<Ref> onlyFor) {}

    /**
     * @param words     such as "Unable to build Forum"
     * @param closedFor the affinities that really close it
     */
    public record OnlySaid(String words, List<Ref> closedFor) {}

    public record Brings(List<Ref> unlocks, List<EffectLine> effects) {}

    /** @param era in which the affinity can research what the trait gives from the start; only for the two that research it */
    public record ShutOut(Ref affinity, Why why, Optional<Integer> era) {}

    /** Why an affinity cannot have a trait. */
    public enum Why {
        /** It brings the same. */
        ALREADY_YOURS,
        /** It cannot start with the technology, only research it. */
        LATER,
        /** It cannot start with the technology either. What it researches has the same name, and does something else. */
        OWN_VERSION,
        /** It cannot even research the technology. */
        NEVER,
        /** The game file only forbids it. */
        FORBIDDEN;

        @Override
        public String toString() {
            return CamelCase.of(this);
        }
    }
}
