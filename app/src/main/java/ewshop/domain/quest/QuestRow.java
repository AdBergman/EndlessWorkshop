package ewshop.domain.quest;

import ewshop.domain.Ref;
import ewshop.domain.quest.Quest.Ending;
import ewshop.domain.quest.Quest.Group;
import ewshop.domain.quest.Quest.Wait;
import java.util.List;
import java.util.Optional;
import org.jspecify.annotations.Nullable;

/** What a list says about a quest that a player can get: enough to choose an answer without opening it. The parts are those of {@link Quest}. */
public record QuestRow(Ref ref, Optional<Group> group, Optional<Place> place, @Nullable List<Ref> factions, boolean customFaction,
                       Optional<Ref> minorFaction, Optional<Wait> comes, List<Ending> endsWhen, List<Answer> answers) {

    public static QuestRow of(Quest quest) {
        return new QuestRow(quest.ref(), quest.group(), quest.place(), quest.factions(), quest.customFaction(), quest.minorFaction(),
                quest.comes(), quest.endsWhen(), quest.answers().stream().map(Answer::inARow).toList());
    }
}
