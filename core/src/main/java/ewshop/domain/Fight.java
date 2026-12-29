package ewshop.domain;

import ewshop.domain.Winning.UnitBonus;
import java.util.List;
import java.util.Optional;
import lombok.Builder;
import org.jspecify.annotations.Nullable;

/**
 * The rules of a battle that hold for every unit. What is null is not known. All shares are in percent, and below 0 for a loss.
 *
 * @param charge            it takes the strike back from its target
 * @param slippingAway      classes that nobody hits for free when they walk away
 * @param classBonuses      more Damage for a hit on a unit of another class
 * @param gearBonuses       the same from what a Hero wears
 * @param higherDamage      for whoever stands higher than its target
 * @param securedDefense    on a District, a resource deposit or a village
 * @param riverDefense      in a river, but not on a bridge
 * @param defendingDefense  for a unit that defends itself instead of attacking
 * @param guardShield       for every unit of an army that guards and is attacked
 * @param retreatHealth     what every unit of a defender loses that retreats, of its highest Health
 * @param commandPostHealth the same for every unit of an army that has lost its Command Post
 * @param minorFactionHealth what the file has for a minor faction in the place of that number
 * @param mostRounds        of a battle, in the words of the game: "five"
 * @param outlooks          what the game calls a battle before it begins, the best one first
 * @param computer          what changes with the difficulty, the easiest first
 */
@Builder
public record Fight(@Nullable StrikingBack strikingBack, @Nullable Charge charge, List<Ref> slippingAway, List<ClassBonus> classBonuses,
                    List<GearBonus> gearBonuses, @Nullable Integer higherDamage, @Nullable Integer securedDefense,
                    @Nullable Integer forestDefense, @Nullable Integer riverDefense, @Nullable Surrounded surrounded, @Nullable BesideEnemy besideEnemy,
                    @Nullable Integer defendingDefense, @Nullable Wounded wounded, @Nullable Integer guardShield, @Nullable Integer retreatHealth,
                    @Nullable Integer commandPostHealth, @Nullable Integer minorFactionHealth, @Nullable String mostRounds, List<String> outlooks,
                    List<ByDifficulty> computer) {

    /** @param times in a round of a battle */
    public record StrikingBack(int times, int percent) {}

    /** @param tiles whoever has moved so many in its turn */
    public record Charge(int tiles, List<Ref> by) {}

    /**
     * What a ranged unit loses with an enemy beside it.
     *
     * @param classes the ranged ones
     */
    public record BesideEnemy(int damage, List<Ref> classes) {}

    /**
     * A class that is made of two has the bonuses of both.
     *
     * @param against the classes that it counts for; empty for Heroes
     */
    public record ClassBonus(int percent, List<Ref> by, List<Ref> against) {}

    /**
     * @param heroClass who alone can wear it; empty when every class can
     * @param against   the classes that it counts for
     */
    public record GearBonus(int percent, Ref item, Optional<String> heroClass, List<Ref> against) {}

    /**
     * @param from    so many enemies beside a unit
     * @param defense what they take away, and each further one again
     */
    public record Surrounded(int from, int defense) {}

    /**
     * @param health when so much is left of it
     * @param damage what is lost then
     * @param most   what is lost when almost nothing is left
     */
    public record Wounded(int health, int damage, int most) {}

    /** Empty where it is as usual. */
    public record ByDifficulty(String name, Optional<UnitBonus> yourUnits, Optional<UnitBonus> theirUnits) {}
}
