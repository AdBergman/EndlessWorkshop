package ewshop.domain.quest;

import ewshop.domain.CamelCase;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import java.util.List;
import java.util.Optional;
import lombok.Builder;
import org.jspecify.annotations.Nullable;

/**
 * A quest: the step of a story, or one that stands alone.
 *
 * @param reachable     a player can get it. The file also has old copies and unfinished ones
 * @param text          what the game says about its chapter, or about the quest itself
 * @param place         in the story of a faction; empty for one that belongs to none, or that no player can reach
 * @param factions      that can get it; null when it comes to whoever plays, or when no player can reach it and the file does not say
 *                      whose it was. Empty when only a faction of the player's own can
 * @param customFaction a faction that the player puts together can get it, too
 * @param minorFaction  that gives it, where only one does
 * @param comes         what it waits for, when the end of the quest before does not bring it at once
 * @param question      what is said when the buttons appear; empty when the quest asks nothing
 * @param meets         the first quest that every road leads through, whatever the player answers
 * @param endsWhen      what ends it, whatever the task is
 */
@Builder
public record Quest(Ref ref, boolean reachable, Optional<Group> group, Optional<List<Piece>> text, Optional<Place> place,
                    @Nullable List<Ref> factions, boolean customFaction, Optional<Ref> minorFaction, Optional<Wait> comes, List<Page> question,
                    List<Answer> answers, Optional<Stop> meets, List<Ending> endsWhen, List<Page> opening, List<Talk> talks) {

    /** What brings a quest. */
    public enum Group {
        STORY,
        /** Of a story, and only for those who failed in it. */
        AFTER_FAILURE,
        AWAKENING,
        CURIOSITY,
        /** From a Hero of the world. */
        HERO,
        /** From a village, for a Parley. */
        VILLAGE,
        TUTORIAL;

        /** The word for it in answers. */
        @Override
        public String toString() {
            return CamelCase.of(this);
        }
    }

    /**
     * @param fromTurn     the first turn on which it can come
     * @param afterChapter of a quest in a story: how long after an earlier chapter began
     * @param afterAnother of an event: how long after some others
     * @param when         that has to hold too: "after the first Tidefall"
     */
    public record Wait(Optional<Integer> fromTurn, Optional<AfterChapter> afterChapter, Optional<AfterAnother> afterAnother, Optional<String> when) {}

    /** @param quest the first one of that chapter */
    public record AfterChapter(int turns, int chapter, Ref quest) {}

    /** The turns that must have passed since the last event that this one has to wait for. How many depends on which one that was. */
    public record AfterAnother(int least, int most) {}

    /** @param failed otherwise it is only cancelled */
    public record Ending(boolean failed, String text) {}
}
