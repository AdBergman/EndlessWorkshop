package ewshop.domain.faction;

import ewshop.domain.EffectLine;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import ewshop.domain.faction.MinorFaction.Price;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import org.jspecify.annotations.Nullable;

/**
 * What holds for every minor faction, and so stands once.
 *
 * @param rebuilding   what a City pays to rebuild a destroyed village in its Territory, which pacifies it too. Null when the game file does not say
 * @param cannotBribe  the factions with a trait that shuts this way to them. Here an empty list means none
 * @param cannotParley the same for the quest that pacifies the villages
 * @param freeBribe    empty when the game says nothing of one that costs nothing
 * @param bribeSkills  what a hero can do about the price while he leads the army that bribes
 * @param otherMeals   the factions for whom the people of a minor faction do not eat what their entry says
 * @param countsItsOwn what the game calls the villages that a bonus for a Protectorate counts. They are those of this one minor faction.
 *                     Empty when the file does not prove it
 */
public record WinningOver(List<Slots> protectorateSlots, @Nullable Price rebuilding, List<Ref> cannotBribe, List<Ref> cannotParley,
                          Optional<FreeBribe> freeBribe, List<BribeSkill> bribeSkills, List<OtherMeal> otherMeals,
                          Optional<String> countsItsOwn) {

    /**
     * A minor faction that joins takes one slot.
     *
     * @param by           empty for those that an empire begins with
     * @param fromTheStart nothing has to be done for them. With a {@code by}, that is a trait that these factions begin with
     * @param asks         what has to be reached for a Deed: "Be the first to pacify 12 Villages."
     * @param onlyFor      the factions that get them this way; an empty list means all of them
     */
    public record Slots(int amount, Optional<Ref> by, boolean fromTheStart, Optional<Integer> era, Optional<List<Piece>> asks, List<Ref> onlyFor) {}

    /**
     * What makes a price higher or lower.
     *
     * @param times   0.75 is 25% less, and 0 is free
     * @param quest   what gives the trait behind it, where nobody begins with that
     * @param onlyFor the factions that can have it; an empty list means all of them
     */
    public record Change(BigDecimal times, Ref by, Optional<Integer> era, Optional<Ref> quest, List<Ref> onlyFor) {}

    /** @param where what has to have reached the village, such as Coral */
    public record FreeBribe(Ref where, List<Ref> onlyFor) {}

    /**
     * @param effects what the game says about the skill
     * @param heroes  those who can learn it, or have it from the start
     */
    public record BribeSkill(Ref skill, List<EffectLine> effects, List<Learner> heroes) {}

    /** @param faction empty for a hero of the world */
    public record Learner(Ref hero, Optional<Ref> faction) {}

    /**
     * With neither {@code paidIn} nor {@code into}, they eat nothing.
     *
     * @param by     the trait behind it; empty for what belongs to the faction itself
     * @param paidIn each costs the same number of this instead of Food, such as Dust
     * @param into   none of them stays: they turn into this, such as Corpses
     */
    public record OtherMeal(Ref faction, Optional<Ref> by, Optional<Ref> paidIn, Optional<Ref> into) {}
}
