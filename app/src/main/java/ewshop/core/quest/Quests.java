package ewshop.core.quest;

import java.util.List;

/**
 * All quests of the game.
 *
 * @param quests  also those that no player can reach any more, so that an old link still opens
 * @param stories of the factions, by their name
 */
public record Quests(List<Quest> quests, List<QuestStory> stories) {}
