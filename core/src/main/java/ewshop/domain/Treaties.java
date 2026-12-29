package ewshop.domain;

import java.util.List;

/**
 * @param all           by name
 * @param discounts     those for all treaties first
 * @param lowestOpinion that an empire can have about another one
 */
public record Treaties(List<Treaty> all, List<Treaty.Discount> discounts, int lowestOpinion, int highestOpinion) {}
