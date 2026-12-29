package ewshop.domain.faction;

import ewshop.domain.Ref;
import java.util.List;

/**
 * The story of a faction, without how it ends.
 *
 * @param starts     when the first choice is offered. At a speed that is not here the game never asks
 * @param sideQuests each name once
 */
public record Story(List<Start> starts, List<Chapter> chapters, List<Ref> sideQuests) {

    /** @param speed the game's name for it, such as Normal */
    public record Start(String speed, int turn) {}

    /**
     * @param steps come one after the other. Of the quests in one step only one comes, by the choices of the player. Each name stands once in
     *              the chapter
     */
    public record Chapter(int number, List<List<Ref>> steps) {}
}
