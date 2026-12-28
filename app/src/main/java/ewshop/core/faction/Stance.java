package ewshop.core.faction;

import ewshop.core.EffectLine;
import ewshop.core.Piece;
import ewshop.core.Ref;
import java.util.List;
import java.util.Optional;

/**
 * An attitude that the empire takes by the choices of its story. Later chapters change what it does, but not its name.
 *
 * @param forms the first one first, then the later ones in the order of the story. One that can never come is not here
 */
public record Stance(String name, List<Form> forms) {

    /** @param openedBy what leads to it */
    public record Form(List<Opening> openedBy, List<EffectLine> effects, List<View> actions) {}

    /**
     * @param answer    of the player in this quest or, where the quest asks nothing, in the one before it. Empty when nothing was asked
     * @param sometimes the game draws one of several outcomes, and this is only one of them
     */
    public record Opening(Ref quest, Optional<String> answer, boolean sometimes) {}

    /**
     * What the clergy thinks of an action.
     *
     * @param clergy             the game's word for it, such as Tolerated
     * @param then               what the Cities of the empire get for doing it
     * @param councilEventChance how often an event in the Council follows, as a fraction: 0.5 is 50%. Empty for never
     */
    public record View(Ref action, String clergy, List<Aftermath> then, Optional<Double> councilEventChance) {}

    /**
     * @param turns empty for one that does not end
     * @param text  what the game says about the status. Some have only this, and no line for an effect
     */
    public record Aftermath(Ref status, Optional<Integer> turns, Optional<List<Piece>> text, List<EffectLine> effects) {}
}
