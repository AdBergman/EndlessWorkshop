package ewshop.gamefile;

import static java.util.stream.Collectors.joining;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.jspecify.annotations.Nullable;

/** What a player has to answer in an event to get a thing. The way to the thing names only the event. */
record EventAnswers(Map<String, EventFlow> events, SpokenTexts texts) {

    /** The words on the buttons: "Sign or Attack". Empty where every answer gives it. */
    Optional<String> thatGive(String key, @Nullable String event) {
        List<EventFlow.Choice> possible = Optional.ofNullable(event).map(events::get).map(EventFlow::possible).orElse(List.of());
        List<EventFlow.Choice> giving = possible.stream().filter(answer -> answer.gives(key)).toList();
        return giving.size() == possible.size() ? Optional.empty()
                : Optional.of(giving.stream().flatMap(answer -> texts.plain(answer.title()).stream()).distinct().collect(joining(" or ")))
                        .filter(words -> !words.isEmpty());
    }
}
