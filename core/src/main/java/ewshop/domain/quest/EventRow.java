package ewshop.domain.quest;

import ewshop.domain.Ref;
import ewshop.domain.quest.Event.Choice;
import ewshop.domain.quest.Event.Moment;
import java.util.List;

/** What a list says about an event: enough to choose an answer without opening it. The parts are those of {@link Event}. */
public record EventRow(Ref ref, Moment moment, List<Ref> onlyFor, List<Ref> notFor, List<Choice> answers) {

    public static EventRow of(Event event) {
        return new EventRow(event.ref(), event.moment(), event.onlyFor(), event.notFor(), event.answers().stream().map(Choice::inARow).toList());
    }
}
