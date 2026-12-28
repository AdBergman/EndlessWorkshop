package ewshop.core.faction;

import ewshop.core.EffectLine;
import ewshop.core.Ref;
import java.util.List;
import java.util.Optional;

/**
 * An attitude that the empire takes by the choices of its story. Later chapters change what it does, but not its name.
 *
 * @param forms the first one first, then the later ones in the order of the story
 */
public record Stance(String name, List<Form> forms) {

    /** @param openedBy the quests with a choice that leads to it */
    public record Form(List<Ref> openedBy, List<EffectLine> effects, List<View> actions) {}

    /**
     * What the clergy thinks of an action.
     *
     * @param clergy             the game's word for it, such as Tolerated
     * @param then               what the Cities of the empire get for doing it
     * @param councilEventChance how often an event in the Council follows, as a fraction: 0.5 is 50%. Empty for never
     */
    public record View(Ref action, String clergy, List<Aftermath> then, Optional<Double> councilEventChance) {}

    /** @param turns empty for one that does not end */
    public record Aftermath(Ref status, Optional<Integer> turns, List<EffectLine> effects) {}
}
