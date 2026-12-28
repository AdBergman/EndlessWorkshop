package ewshop.atelier;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;
import org.jspecify.annotations.Nullable;

/**
 * An event in the words of the export.
 *
 * @param opening the talk of its window. Without one the player sees no window, and the game answers by itself
 */
record EventFlow(Trigger trigger, @JsonProperty("wait") @Nullable Pause pause, @Nullable String opening, List<Choice> answers) {

    /**
     * @param onlyIf what must hold when it comes
     * @param picks  what the game looks for before
     */
    record Trigger(@Nullable Conditions onlyIf, @Nullable Conditions picks) {}

    /** @param fromStart the first turn on which it can come */
    record Pause(@Nullable Integer fromStart) {}

    record Choice(@Nullable Conditions onlyIf, List<Effect> effects) {}
}
