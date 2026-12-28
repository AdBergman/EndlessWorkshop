package ewshop.core.faction;

import ewshop.core.Ref;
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

    /** @param quests each name once. A chapter with several takes one of them, by the choices of the player */
    public record Chapter(int number, List<Ref> quests) {}
}
