package ewshop.application.codex;

import ewshop.domain.Active;
import ewshop.domain.CamelCase;
import ewshop.domain.EffectLine;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import ewshop.domain.codex.AsTheGameHasIt.OutOfDate;
import ewshop.domain.codex.CouncilPeople;
import ewshop.domain.codex.Relation;
import ewshop.domain.codex.Relation.Lasts;
import ewshop.domain.codex.Relation.Reach;
import ewshop.domain.codex.Relation.When;
import ewshop.domain.codex.Status;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;
import lombok.Builder;

/**
 * What the Codex says about one thing. A part without anything in it is not there.
 *
 * @param text                 what the game says about it; the tale stands apart
 * @param alsoCalled           a sentence with the name that some of the game's texts have for it
 * @param outOfDate            what the game says about it and is not true any more
 * @param onlyADraft           all that the game has about it is a text that it marks as not finished
 * @param effects              what it does
 * @param never                lines of its tooltip that never happen by the rules of the game
 * @param people               what a population needs and brings
 * @param councilor            what a Notable or an effect in the Council is there, such as Economic Councilor. It works in any seat
 * @param points               what a trait costs in a faction that the player puts together
 * @param era                  that an Era effect comes with
 * @param ruleOfBattle         nobody has this ability: the game applies it to every unit
 * @param notInTheStandardGame a way to win that the settings of the standard game do not have
 * @param whoHas               it
 * @param council              who else has this effect in the Council, without a page of their own
 * @param broughtBy            what gives it, by itself or after an answer
 * @param spreadBy             what only brings it to more units, from one that has it
 * @param origin               why nothing stands there that has it or gives it
 * @param takenAwayBy          only from others. How a status ends by itself stands with the status
 * @param brings               what comes with it, with what that does
 * @param neededBy             what cannot be had or done without it
 * @param notWith              what cannot be had or done with it
 * @param askedForBy           what is different when it is there, by how that is said
 * @param takesTheEffectOf     whoever has it gets nothing from these
 * @param namedIn              the texts that link to a word of the game. That says nothing about what the two have to do with each other
 * @param sameName             other things that are called the same
 */
@Builder(toBuilder = true)
public record Entry(Ref ref, Optional<Ref> faction, Optional<List<Piece>> text, Optional<String> alsoCalled, Optional<OutOfDate> outOfDate,
                    boolean onlyADraft, Optional<List<EffectLine>> effects, Optional<List<EffectLine>> never,
                    Optional<List<Piece>> lore, Optional<Status> status, Optional<Active> active, Optional<People> people, Optional<String> councilor,
                    Optional<Integer> points, Optional<Integer> era, boolean ruleOfBattle, boolean notInTheStandardGame, Optional<List<Owner>> whoHas, Optional<CouncilPeople> council,
                    Optional<List<Cause>> broughtBy, Optional<List<Cause>> spreadBy, Optional<Origin> origin, Optional<List<Cause>> takenAwayBy,
                    Optional<List<Brought>> brings, Optional<List<Ref>> neededBy, Optional<List<Ref>> notWith,
                    Optional<List<Asking>> askedForBy, Optional<List<Ref>> takesTheEffectOf,
                    Optional<List<Ref>> namedIn, Optional<List<Same>> sameName) {

    /** It says what it does, and of who has it, what gives it, what it brings and what is called the same only the names. */
    boolean isOnlyWordsAndNames() {
        return Stream.of(alsoCalled, outOfDate, never, lore, status, active, people, points, council, spreadBy, origin, takenAwayBy, neededBy, notWith, askedForBy, takesTheEffectOf,
                        namedIn).allMatch(Optional::isEmpty) && !ruleOfBattle && !notInTheStandardGame
                && effects.stream().flatMap(List::stream).allMatch(line -> line.formula().isEmpty())
                && broughtBy.stream().flatMap(List::stream).allMatch(cause -> cause.equals(Cause.named(cause.by())))
                && brings.stream().flatMap(List::stream).allMatch(one -> one.equals(Brought.named(one.ref())));
    }

    /** Only of a kind that a player gets from somewhere. The page has the words for these. */
    public enum Origin {
        /** Nothing in the game's files gives it: either the game sets it itself, or it is not used. */
        NOTHING,
        /** Something in the game's files names it, and they do not say how a player comes by it. */
        NOT_KNOWN;

        private final String word = CamelCase.of(this);

        /** The word for it in answers. */
        @Override
        public String toString() {
            return word;
        }
    }

    /**
     * @param who          has the ability or the trait that does it
     * @param origin       why nobody has it
     * @param ruleOfBattle nobody has it either, because the game applies it to every unit
     * @see Relation
     */
    public record Cause(Ref by, Optional<String> answer, Optional<String> stance, Optional<When> when, Optional<List<Reach>> reaches,
                        Optional<Lasts> lasts, Optional<Integer> turns, boolean forGood, boolean notAlways, Optional<List<Owner>> who,
                        Optional<Origin> origin, boolean ruleOfBattle) {

        private static Cause named(Ref by) {
            return new Cause(by, Optional.empty(), Optional.empty(), Optional.empty(), Optional.empty(), Optional.empty(), Optional.empty(), false, false,
                    Optional.empty(), Optional.empty(), false);
        }
    }

    /**
     * @param words the condition, the same for all of them. Empty for the task or the reward of a quest, and for the reach of an effect: then
     *              either all of them are quests, or none is
     */
    public record Asking(Optional<String> words, List<Cause> by) {}

    /**
     * @param effects    what a status, an ability, a trait or an effect in the Council does. The rest has a page that says it
     * @param onlySpread it brings the status only to more units, from one that has it already
     */
    public record Brought(Ref ref, Optional<List<EffectLine>> effects, boolean onlyADraft, Optional<List<Reach>> reaches, Optional<Lasts> lasts,
                          boolean onlySpread) {

        private static Brought named(Ref ref) {
            return new Brought(ref, Optional.empty(), false, Optional.empty(), Optional.empty(), false);
        }
    }

    /**
     * What tells it from the thing of the entry. Who has it, and the rest below, stands there only where the words do not.
     *
     * @param on              who can have it, of a status
     * @param inBattle        this status only exists in a battle
     * @param says            the first effect that the thing of the entry does not have, and what stands under it if it is a heading. Without
     *                        one the paragraphs that the entry does not have
     * @param saysNothingElse the game has words about it, and the thing of the entry has all of them too
     */
    @Builder
    public record Same(Ref ref, Optional<Ref> faction, Optional<Status.On> on, boolean inBattle, Optional<List<EffectLine>> says,
                       boolean saysNothingElse, boolean onlyADraft, Optional<List<Ref>> whoHas, Optional<List<Ref>> broughtBy, Optional<Origin> origin) {}
}
