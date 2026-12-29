package ewshop.domain;

import java.util.List;
import java.util.Optional;
import org.jspecify.annotations.Nullable;

/**
 * The rules about getting heroes and using them. Each is null when not known.
 *
 * @param drafts      everything that offers a choice of heroes, of which the player takes one
 * @param mercenaries the heroes on the market
 * @param seats       of the Council. The effect of a Councilor belongs to a kind of Councilor and works in any seat
 * @param seatChange  Dust for a change in the Council between two Monsoons, by how often the player paid for one
 * @param havenLevel  the level that a hero needs to build a Haven
 */
public record HeroRules(@Nullable List<Draft> drafts, Mercenaries mercenaries, @Nullable List<Seat> seats, @Nullable Rise seatChange,
                        @Nullable Integer havenLevel) {

    /** A number that rises by the same amount each time. */
    public record Rise(int first, int more) {}

    /**
     * @param by   the technology or the deed that starts it
     * @param era  of the technology
     * @param text what to do for a deed
     */
    public record Draft(Ref by, Optional<Integer> era, Optional<List<Piece>> text, Gift.Heroes heroes) {}

    /**
     * @param needs  the District that opens the market
     * @param level  of new heroes there, by the Tidefall that brings them, from the first
     * @param upkeep Dust each turn that such a hero costs more than another, by the level of the hero, from 1
     */
    public record Mercenaries(@Nullable Ref needs, @Nullable Rise level, @Nullable Rise upkeep) {}

    /**
     * @param monsoons how many must have started before it opens; empty when it does not wait for one
     * @param onlyFor  the factions of the game that can have it; an empty list means all of them
     * @param words    who has it and what opens it, in a sentence
     */
    public record Seat(String name, Optional<Integer> monsoons, List<Ref> onlyFor, String words) {}
}
