package ewshop.api;

import ewshop.application.codex.Codex;
import ewshop.application.codex.InTheFiles;
import ewshop.application.heading.Heading;
import ewshop.domain.Ref;
import ewshop.domain.quest.Event;
import ewshop.domain.quest.Event.Choice;
import ewshop.domain.quest.Event.Moment;
import ewshop.domain.quest.Event.Nobodys;
import ewshop.domain.quest.Page;
import ewshop.domain.quest.Quest.Wait;
import java.util.List;
import java.util.Optional;
import lombok.Builder;
import lombok.NonNull;

/**
 * The page of one event. The fields that are not explained here are those of {@link Event}.
 *
 * @param inFiles what /api/game/things/{key}/files has about it. The page offers that only where there is something
 * @param heading what the page is called in the tab of a browser
 */
@Builder
record EventResponse(@NonNull Ref ref, @NonNull Moment moment, @NonNull List<Ref> onlyFor, @NonNull List<Ref> notFor,
                     @NonNull List<Ref> broughtBy, @NonNull Optional<Wait> comes, boolean once, @NonNull List<Page> question,
                     @NonNull List<Choice> answers, @NonNull List<Nobodys> nobodys, @NonNull List<Page> opening,
                     @NonNull List<List<Page>> after, @NonNull Optional<InTheFiles.Has> inFiles, @NonNull Heading heading) {

    static EventResponse of(Event event, Heading heading, Codex codex) {
        return builder()
                .ref(event.ref())
                .moment(event.moment())
                .onlyFor(event.onlyFor())
                .notFor(event.notFor())
                .broughtBy(event.broughtBy())
                .comes(event.comes())
                .once(event.once())
                .question(event.question())
                .answers(event.answers())
                .nobodys(event.nobodys())
                .opening(event.opening())
                .after(event.after())
                .inFiles(codex.has(event.ref()))
                .heading(heading)
                .build();
    }
}
