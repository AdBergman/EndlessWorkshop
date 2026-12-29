package ewshop.domain.faction;

import ewshop.domain.EffectLine;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import java.math.BigDecimal;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

/**
 * An attitude that the empire takes by the choices of its story. Later chapters change what it does, but not its name.
 *
 * @param forms the first one first, then the later ones in the order of the story. One that can never come is not here
 */
public record Stance(String name, List<Form> forms) {

    /**
     * @param openedBy what leads to it
     * @param effects  what holds all the time. What only an action brings about stands with that action, and so does what happens to its price
     */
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
     * @param forbidden          the empire cannot do it in this stance
     * @param priceTimes         what this stance does to the price of the action: 0.5 is half of it. Empty when it leaves it alone
     * @param where              what the action has to have reached, so that what it gives holds there. Empty where the lines say it themselves
     * @param gives              what the action gives in this stance, beside what its own text says
     * @param then               what follows for doing it
     * @param councilEventChance how often an event in the Council follows, as a fraction: 0.5 is 50%. Empty for never
     */
    public record View(Ref action, String clergy, boolean forbidden, Optional<BigDecimal> priceTimes, Optional<Place> where,
                       List<EffectLine> gives, List<Aftermath> then, Optional<Double> councilEventChance) {}

    /** Something that an action leaves its status on. */
    public enum Place {
        SETTLEMENT,
        OBSERVATORY,
        POPULATION;

        /** The word for it in answers. */
        @Override
        public String toString() {
            return name().toLowerCase(Locale.ROOT);
        }
    }

    /**
     * @param on    whom it reaches
     * @param turns empty for one that does not end
     * @param text  what the game says about the status. Some have only this, and no line for an effect
     */
    public record Aftermath(Ref status, Reach on, Optional<Integer> turns, Optional<List<Piece>> text, List<EffectLine> effects) {}

    public enum Reach {
        /** All Cities and Camps of the empire that did it. The file knows no other. */
        SETTLEMENTS;

        /** The word for it in answers and in the export. */
        @Override
        public String toString() {
            return name().toLowerCase(Locale.ROOT);
        }
    }
}
