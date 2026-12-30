package ewshop.api;

import ewshop.application.codex.Codex;
import ewshop.application.codex.InTheFiles;
import ewshop.application.heading.Heading;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import ewshop.domain.quest.Answer;
import ewshop.domain.quest.Page;
import ewshop.domain.quest.Place;
import ewshop.domain.quest.Quest;
import ewshop.domain.quest.Quest.Ending;
import ewshop.domain.quest.Quest.Group;
import ewshop.domain.quest.Quest.Wait;
import ewshop.domain.quest.Stop;
import ewshop.domain.quest.Talk;
import java.util.List;
import java.util.Optional;
import lombok.Builder;
import lombok.NonNull;
import org.jspecify.annotations.Nullable;

/**
 * The page of one quest. The fields that are not explained here are those of {@link Quest}.
 *
 * @param inFiles what /api/game/things/{key}/files has about it. The page offers that only where there is something
 * @param heading what the page is called in the tab of a browser
 */
@Builder
record QuestResponse(@NonNull Ref ref, boolean reachable, @NonNull Optional<Group> group, @NonNull Optional<List<Piece>> text,
                     @NonNull Optional<Place> place, @Nullable List<Ref> factions, boolean customFaction, @NonNull Optional<Ref> minorFaction,
                     @NonNull Optional<Wait> comes, @NonNull List<Page> question, @NonNull List<Answer> answers, @NonNull Optional<Stop> meets,
                     @NonNull List<Ending> endsWhen, @NonNull List<Page> opening, @NonNull List<Talk> talks,
                     @NonNull Optional<InTheFiles.Has> inFiles, @NonNull Heading heading) {

    static QuestResponse of(Quest quest, Heading heading, Codex codex) {
        return builder()
                .ref(quest.ref())
                .reachable(quest.reachable())
                .group(quest.group())
                .text(quest.text())
                .place(quest.place())
                .factions(quest.factions())
                .customFaction(quest.customFaction())
                .minorFaction(quest.minorFaction())
                .comes(quest.comes())
                .question(quest.question())
                .answers(quest.answers())
                .meets(quest.meets())
                .endsWhen(quest.endsWhen())
                .opening(quest.opening())
                .talks(quest.talks())
                .inFiles(codex.has(quest.ref()))
                .heading(heading)
                .build();
    }
}
