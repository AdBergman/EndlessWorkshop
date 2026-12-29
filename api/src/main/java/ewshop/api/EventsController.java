package ewshop.api;

import static java.util.stream.Collectors.toMap;

import com.fasterxml.jackson.annotation.JsonUnwrapped;
import ewshop.application.codex.Codex;
import ewshop.application.heading.Heading;
import ewshop.application.heading.QuestHeadings;
import ewshop.domain.GameData;
import ewshop.domain.quest.Event;
import ewshop.domain.quest.EventRow;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/game/events")
class EventsController {
    private final EventsAnswer index;
    private final Map<String, EventAnswer> events;

    EventsController(GameData game, Codex codex) {
        index = new EventsAnswer(game.quests().events().stream().map(EventRow::of).toList());
        var headings = new QuestHeadings(game.quests());
        events = game.quests().events().stream().collect(toMap(event -> event.ref().key(), event ->
                new EventAnswer(ThingWithFiles.of(event, event.ref(), codex), headings.of(event))));
    }

    record EventsAnswer(List<EventRow> events) {}

    record EventAnswer(@JsonUnwrapped ThingWithFiles<Event> event, Heading heading) {}

    /** All that a player can get, without the talk. */
    @GetMapping
    EventsAnswer events() {
        return index;
    }

    @GetMapping("/{key}")
    EventAnswer event(@PathVariable String key) {
        return Optional.ofNullable(events.get(key))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "The game data has no event with this key."));
    }
}
