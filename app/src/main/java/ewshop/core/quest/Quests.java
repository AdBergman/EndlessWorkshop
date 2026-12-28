package ewshop.core.quest;

import java.util.List;

/**
 * All quests and events of the game.
 *
 * @param quests  also those that no player can reach any more, so that an old link still opens
 * @param stories of the factions, by their name
 * @param events  that a player can get, by their name
 */
public record Quests(List<Quest> quests, List<QuestStory> stories, List<Event> events) {}
