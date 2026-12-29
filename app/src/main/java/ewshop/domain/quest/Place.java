package ewshop.domain.quest;

import ewshop.domain.Ref;
import java.util.List;

/**
 * Where a quest stands in a story.
 *
 * @param step         counted on the road that leads to it, from 1 in each chapter. Several quests can have the same chapter and step
 * @param after        the answers that lead onto its road; empty as long as there is only one road
 * @param afterFailure it stands on a road that only a failure opens
 */
public record Place(Ref faction, int chapter, int step, List<String> after, boolean afterFailure) {}
