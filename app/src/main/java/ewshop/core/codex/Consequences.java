package ewshop.core.codex;

import ewshop.core.GameData;
import ewshop.core.Kind;
import ewshop.core.Ref;
import ewshop.core.Treaty;
import ewshop.core.codex.Relation.Way;
import ewshop.core.faction.MajorFaction;
import ewshop.core.quest.Answer;
import ewshop.core.quest.Event;
import ewshop.core.quest.Outcome;
import ewshop.core.quest.Outcome.Sort;
import ewshop.core.quest.Outcomes;
import ewshop.core.quest.Quest;
import ewshop.core.quest.Task;
import java.util.EnumSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Stream;

/** What quests, events, stances and treaties have to do with other things. Their own pages say it too, from their side. */
final class Consequences {
    private static final Set<Sort> GIVES = EnumSet.of(Sort.HERO_TRAIT, Sort.NOTABLE_JOINS, Sort.POPULATION, Sort.STATUS, Sort.TRAIT,
            Sort.UNIT_ABILITY, Sort.UNLOCK);
    private static final Set<Sort> TAKES_AWAY = EnumSet.of(Sort.STATUS_ENDS, Sort.UNIT_ABILITY_ENDS);

    private Consequences() {}

    static Stream<Relation> of(GameData game) {
        return Stream.of(game.quests().quests().stream().filter(Quest::reachable).flatMap(Consequences::of),
                game.quests().events().stream().flatMap(Consequences::of), game.majorFactions().stream().flatMap(Consequences::of),
                game.treaties().all().stream().flatMap(Consequences::of)).flatMap(all -> all);
    }

    private static Stream<Relation> of(Quest quest) {
        return quest.answers().stream().flatMap(answer -> Stream.concat(
                answer.gives().stream().flatMap(gives -> of(gives, quest.ref(), answer.word(), false)),
                answer.tasks().stream().flatMap(task -> task.gives().stream()).flatMap(gives ->
                        of(gives, quest.ref(), answer.word(), false).map(one -> isAlwaysThere(one, answer) ? one : maybe(one)))));
    }

    /** The game picks one of the tasks, and only some of them can bring it. */
    private static boolean isAlwaysThere(Relation relation, Answer answer) {
        return answer.tasks().stream().map(Task::gives).allMatch(gives -> gives.stream()
                .flatMap(some -> of(some, relation.by(), relation.answer(), false)).anyMatch(relation::equals));
    }

    private static Relation maybe(Relation one) {
        return Relation.start(one.of(), one.way(), one.by()).answer(one.answer()).turns(one.turns()).notAlways(true).build();
    }

    private static Stream<Relation> of(Event event) {
        return event.answers().stream().flatMap(answer -> of(answer.gives(), event.ref(), Optional.of(answer.word()), false));
    }

    private static Stream<Relation> of(Outcomes outcomes, Ref by, Optional<String> answer, boolean notAlways) {
        return Stream.of(outcomes.shown(), outcomes.notShown(), outcomes.unsaid()).flatMap(List::stream)
                .flatMap(one -> wayOf(one).stream().flatMap(way -> one.things().stream().map(thing -> Relation.start(thing, way, by).answer(answer)
                        .turns(one.turns()).notAlways(notAlways || one.oneOf() || one.onlyIf().isPresent()).build())));
    }

    private static Optional<Way> wayOf(Outcome outcome) {
        if (TAKES_AWAY.contains(outcome.sort())) {
            return Optional.of(Way.TAKES_AWAY);
        }
        boolean isLost = outcome.sort() == Sort.POPULATION && outcome.gain().equals(Optional.of(false));
        return GIVES.contains(outcome.sort()) && !isLost ? Optional.of(Way.GIVES) : Optional.empty();
    }

    /** What the clergy does after an action depends on the stance. */
    private static Stream<Relation> of(MajorFaction faction) {
        return faction.stances().stream().flatMap(stance -> stance.forms().stream().flatMap(form -> form.actions().stream())
                .flatMap(view -> view.then().stream().map(status -> Relation.start(status.status(), Way.GIVES, view.action())
                        .stance(Optional.of(stance.name())).turns(status.turns()).build())));
    }

    private static Stream<Relation> of(Treaty treaty) {
        return Stream.of(treaty.conditions(), treaty.instead()).flatMap(List::stream).filter(condition -> !condition.mustNot())
                .flatMap(condition -> condition.thing().stream().flatMap(thing -> Stream.concat(
                        Stream.of(Relation.of(thing, Way.NEEDS, treaty.ref())),
                        giversOf(condition).map(giver -> Relation.of(thing, Way.GIVES, giver)))));
    }

    /** What a quest gives stands with the quest already, and there with its answer. */
    private static Stream<Ref> giversOf(Treaty.Condition condition) {
        return condition.givenBy().stream().map(Treaty.Giver::ref).filter(giver -> giver.kind() != Kind.QUEST);
    }
}
