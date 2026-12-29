package ewshop.domain.quest;

import ewshop.domain.Ref;
import ewshop.domain.faction.Story.Start;
import java.util.List;
import java.util.Optional;

/**
 * The story of a faction, from its first quest to all of its ends.
 *
 * @param starts       when the first quest comes. At a speed that is not here the game never asks
 * @param quests       how many steps it has on all roads together, without those after a failure
 * @param choices      in how many of them the player answers
 * @param steps        up to the end, or to where the roads part for good
 * @param afterFailure what only those see who fail
 */
public record QuestStory(Ref faction, List<Start> starts, int chapters, int quests, int choices, List<Step> steps, List<Failure> afterFailure) {

    /**
     * @param canBeSkipped the story can also pass it by, and no answer decides that
     * @param comes        what it waits for, when the end of the quest before does not bring it at once
     * @param roads        that part here. The step behind this one in the list is where they meet again; without one they never do
     */
    public record Step(Ref quest, Place place, boolean canBeSkipped, Optional<Quest.Wait> comes, List<Answer> answers, List<Road> roads) {}

    /**
     * @param after the answers that lead onto it
     * @param steps empty when it leads at once to where the roads meet, or to the end of the story
     */
    public record Road(List<String> after, List<Step> steps) {}

    /** @param of the quest that was not done */
    public record Failure(Stop of, List<Step> steps) {}
}
