package ewshop.domain;

import java.util.Comparator;
import java.util.List;
import java.util.Optional;

/**
 * One way to get a thing.
 *
 * @param from      what gives it, if that has a page
 * @param name      its name, if it has no page. Without both, the game has no name for it
 * @param opens     what the way opens; empty when it gives the thing itself
 * @param era       the first Era of this way; empty from the start, and for what does not come with an Era
 * @param step      which step of a gauge or a population
 * @param answer    what the player has to answer in the quest or the event, in the words of the buttons; empty where that does not matter
 * @param sometimes only in some versions of the quest
 * @param oneOfSeveral it gives one of several things, so perhaps another
 * @param oneOf     so many things there are of which it gives one; empty where the file does not say it of this way
 * @param onlyFor   the factions of the game this way works for; an empty list means all of them. Factions that players make are not counted
 */
public record Source(Way way, Optional<Ref> from, Optional<String> name, Optional<Opens> opens, Optional<Integer> era,
                     Optional<Integer> step, Optional<String> answer, boolean sometimes, boolean oneOfSeveral, Optional<Integer> oneOf,
                     List<Ref> onlyFor) {
    public static final Comparator<Source> SUREST_FIRST = Comparator.comparing(Source::rank);

    private int rank() {
        return switch (way) {
            case STARTING_ARMY -> 0;
            case TECHNOLOGY, MINOR_FACTION -> sometimes ? 4 : 1;
            case QUEST, EVENT, WORLD_HERO -> 4;
            default -> sometimes ? 4 : 2;
        };
    }

    public enum Way {
        ABILITY,
        /** It can be among the heroes that a player is offered. */
        DRAW,
        ERA_EFFECT,
        EVENT,
        EVOLUTION,
        GAUGE,
        /** A hero comes with it. */
        HERO_GEAR,
        /** A hero who has learned the skill can make or find it. */
        HERO_SKILL,
        IMPROVEMENT,
        MARKET,
        MINOR_FACTION,
        POPULATION,
        /** It comes with the profile of the player, from outside the game. */
        PROFILE,
        QUEST,
        /** A faction begins the game with it. */
        STARTING_ARMY,
        TECHNOLOGY,
        TRAIT,
        VICTORY_PATH,
        WORLD_HERO;

        @Override
        public String toString() {
            return CamelCase.of(this);
        }
    }

    public enum Opens {
        BUILD,
        EVOLUTION,
        RESEARCH;

        @Override
        public String toString() {
            return CamelCase.of(this);
        }
    }
}
