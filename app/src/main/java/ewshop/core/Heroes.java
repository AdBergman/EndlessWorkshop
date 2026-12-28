package ewshop.core;

import java.util.List;
import java.util.Optional;
import org.jspecify.annotations.Nullable;

/**
 * The heroes with everything they share, each once.
 *
 * @param attributes Might and the other three, in the order of the game
 * @param abilities  every ability of these heroes. What their skills and equipment give is not among them
 * @param trees      every tree of these heroes
 * @param skills     every skill in these trees
 * @param hirePrices Dust for a hero on the market, by the number of heroes hired there before and then by the level of the hero, from 1. Before
 *                   discounts. The game goes on after the end of both lists. Null when not known
 */
public record Heroes(List<Hero> heroes, List<HeroClass> classes, List<Attribute> attributes, List<Trait> traits,
                     List<CouncilorEffect> councilorEffects, List<Ability> abilities, List<SkillTree> trees, List<HeroSkill> skills,
                     @Nullable List<List<Integer>> hirePrices, HeroRules rules) {

    public record HeroClass(String name, Optional<List<Piece>> text) {}

    /**
     * @param number the name of its number in {@link Hero.Numbers}
     * @param really what one point adds by the game's rules, only where the text has another amount
     */
    public record Attribute(String number, Ref ref, Optional<List<Piece>> text, Optional<EffectLine.Amount> really) {}

    /**
     * @param yields  what it gives, as numbers
     * @param counted the numbers of a hero with it have in them already what it adds
     */
    public record Trait(Ref ref, List<Yield> yields, List<EffectLine> effects, boolean counted) {}

    /**
     * @param seat   the kind of Councilor that it makes of a hero, by the seat of that name, such as Defense Councilor. It works in any seat
     * @param yields what it gives, as numbers
     * @param saves  what has to be paid in these yields is less with it
     */
    public record CouncilorEffect(Ref ref, String seat, List<Yield> yields, List<Yield.Kind> saves, List<EffectLine> effects) {}
}
