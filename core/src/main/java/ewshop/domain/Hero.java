package ewshop.domain;

import java.util.List;
import java.util.Optional;
import lombok.Builder;

/**
 * A hero. Some that only a quest gives are marked as internal in the game file, and are not here. Names repeat: only the faction or the key
 * tells two of the same name apart.
 *
 * @param faction             empty for a hero of the world
 * @param heroClass           its name, such as Archer. A unit class is something else
 * @param start               at level 1, without what the hero wears
 * @param withGear            the same with what it wears
 * @param perLevel            what each further level adds by itself
 * @param range               with its weapon, in tiles
 * @param gear                what it wears when it comes
 * @param trees               where it can learn its skills
 * @param drawnWithPopulation a Hero Draft offers it only to its own faction, and where Population of that faction lives
 */
@Builder
public record Hero(Ref ref, Optional<Ref> faction, String heroClass, Ref unitClass, Numbers start, Numbers withGear, Growth perLevel, int range,
                   List<Ref> gear, List<Ref> traits, Ref councilorEffect, List<Ref> abilities, List<Ref> trees, List<Source> sources,
                   boolean drawnWithPopulation, Optional<List<Piece>> lore) {

    /**
     * A Hero Draft offers every hero of a minor faction to everybody. One of a major faction it offers to that faction, and to an empire in
     * which Population of the faction lives. The game's code has this rule, and no record in the file.
     */
    public static boolean isDrawnWithPopulation(Optional<Ref> faction, List<Source> sources) {
        return faction.filter(one -> one.kind() == Kind.MAJOR_FACTION).isPresent()
                && sources.stream().anyMatch(source -> source.way() == Source.Way.DRAW);
    }

    /** @param criticalChance a fraction: 0.05 is 5% */
    @Builder
    public record Numbers(int health, int damageMin, int damageMax, int defense, double criticalChance, int movement, int might,
                          int determination, int intuition, int resilience) {}

    /** @param damage as much for the lowest as for the highest */
    public record Growth(int health, int damage) {}
}
