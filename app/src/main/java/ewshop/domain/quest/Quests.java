package ewshop.domain.quest;

import ewshop.domain.quest.Quest.Group;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;

/**
 * All quests and events of the game.
 *
 * @param quests  also those that no player can reach any more, so that an old link still opens
 * @param stories of the factions, by their name
 * @param events  that a player can get, by their name
 */
public record Quests(List<Quest> quests, List<QuestStory> stories, List<Event> events) {
    /** The quests of a story stand in the story. A tutorial has its own game. */
    private static final Set<Group> OUTSIDE_A_STORY = EnumSet.of(Group.AWAKENING, Group.CURIOSITY, Group.HERO, Group.VILLAGE);

    public List<Quest> outsideTheStories() {
        return quests.stream().filter(quest -> quest.group().filter(OUTSIDE_A_STORY::contains).isPresent()).toList();
    }
}
