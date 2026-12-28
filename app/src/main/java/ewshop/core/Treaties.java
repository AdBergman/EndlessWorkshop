package ewshop.core;

import java.util.List;

/**
 * @param all           by name
 * @param lowestOpinion that an empire can have about another one
 */
public record Treaties(List<Treaty> all, int lowestOpinion, int highestOpinion) {}
