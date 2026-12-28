package ewshop.atelier;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.jspecify.annotations.Nullable;

/**
 * An event in the words of the export.
 *
 * @param again   how often it comes
 * @param opening the talk of its window. Without one the player sees no window, and the game answers by itself
 * @param windows the talks by their name
 */
record EventFlow(Trigger trigger, String again, @JsonProperty("wait") @Nullable Pause pause, @Nullable String opening, List<Choice> answers,
                 Map<String, Optional<List<TalkPage>>> windows) {

    /**
     * @param event    the moment
     * @param onlyIf   what must hold then
     * @param picks    what the game looks for before
     * @param raisedBy who can bring the moment about, if not everybody can
     */
    record Trigger(String event, @Nullable Conditions onlyIf, @Nullable Conditions picks, @Nullable RaisedBy raisedBy) {}

    record RaisedBy(List<String> factions) {}

    /**
     * @param fromStart the first turn on which it can come
     * @param after     how long it cannot come after an event of these kinds. The first one is its own kind
     */
    record Pause(@Nullable Integer fromStart, @Nullable List<After> after) {}

    record After(String category, Integer turns) {}

    /** Empty for an event that does not wait for others. */
    Optional<After> afterItsOwnKind() {
        return Optional.ofNullable(pause).map(Pause::after).flatMap(all -> all.stream().findFirst());
    }

    /**
     * @param title       the word on the button
     * @param description the sentence below it
     * @param dialog      what is said after it
     */
    record Choice(@Nullable String title, @Nullable String description, @Nullable Conditions onlyIf, @Nullable String dialog,
                  List<Effect> effects) {}
}
