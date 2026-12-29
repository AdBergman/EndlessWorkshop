package ewshop.domain;

import java.util.List;
import java.util.Optional;
import org.jspecify.annotations.Nullable;

/**
 * How a skill is used in a battle.
 *
 * @param use       how often, in words, such as "Once in a battle"
 * @param range     in tiles, 0 is where the user stands; empty when it reaches as far as the user's own attack
 * @param tiles     how many it hits at once, with the one it is used on. Null when not known
 * @param around    these are the tile it is used on and the six around it
 * @param growsWith the attributes of a hero that raise its amounts, by their names in {@link Hero.Numbers}. Null when not known
 */
public record Active(String use, Optional<Integer> range, @Nullable Integer tiles, boolean around, @Nullable List<String> growsWith) {}
