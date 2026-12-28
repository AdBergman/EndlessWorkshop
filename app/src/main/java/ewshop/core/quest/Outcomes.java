package ewshop.core.quest;

import java.util.List;

/**
 * What an answer brings, good or bad.
 *
 * @param shown    what the game's window shows
 * @param notShown what happens as well, and the game does not show it
 */
public record Outcomes(List<Outcome> shown, List<Outcome> notShown) {}
