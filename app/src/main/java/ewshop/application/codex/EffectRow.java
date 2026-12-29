package ewshop.application.codex;

import static java.util.Comparator.comparing;
import static java.util.function.Predicate.not;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.summingInt;
import static java.util.stream.Collectors.toCollection;

import ewshop.application.codex.Entry.Cause;
import ewshop.application.codex.Entry.Origin;
import ewshop.domain.CamelCase;
import ewshop.domain.EffectLine;
import ewshop.domain.GameData;
import ewshop.domain.Kind;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import ewshop.domain.Thing;
import ewshop.domain.codex.Does;
import ewshop.domain.codex.Relation.Lasts;
import ewshop.domain.codex.Status;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;
import java.util.stream.Stream;

/**
 * A row in the list of abilities and statuses. They stand in one list, because a player who sees an icon cannot know which of the two it is.
 *
 * @param negative     a status that is bad for whoever has it
 * @param lasts        how long a status stays that a battle brings; more than one where that depends on what brings it
 * @param endsEarlier  something in the battle can end it before that
 * @param text         what the game says about it
 * @param onlyADraft   all that the game has about it is a text that it marks as not finished
 * @param does         of an ability in a battle; one without any of these can still change numbers. A status has none of these words
 * @param who          how many have it or bring it, by the word for their kind. Who has an ability that brings a status counts too
 * @param setByTheGame a rule of the game brings this status, and no thing that a player can look up
 */
public record EffectRow(Ref ref, Group group, boolean negative, Optional<Integer> turns, Optional<Set<Lasts>> lasts,
                        boolean endsEarlier, Optional<List<Piece>> text, boolean onlyADraft, Optional<List<EffectLine>> effects,
                        Optional<List<EffectLine>> never, Optional<Set<Does>> does,
                        Optional<Map<String, Integer>> who, boolean setByTheGame, Optional<Origin> origin) {

    /** In the order of the list. */
    public enum Group {
        BATTLE_STATUS,
        /** On the map. */
        UNIT_STATUS,
        ACTIVE_SKILL,
        PASSIVE_SKILL,
        RULE_OF_BATTLE,
        SETTLEMENT_STATUS,
        /** Of an empire, a Hero, a Haven or a Territory. */
        OTHER_STATUS;

        /** The word for it in answers. */
        @Override
        public String toString() {
            return CamelCase.of(this);
        }

        private static Group of(Entry entry) {
            return entry.status().map(Group::of).orElseGet(() ->
                    entry.ruleOfBattle() ? RULE_OF_BATTLE : entry.active().isPresent() ? ACTIVE_SKILL : PASSIVE_SKILL);
        }

        private static Group of(Status status) {
            if (status.inBattle()) {
                return BATTLE_STATUS;
            }
            return switch (status.on()) {
                case UNIT -> UNIT_STATUS;
                case SETTLEMENT -> SETTLEMENT_STATUS;
                default -> OTHER_STATUS;
            };
        }
    }

    /** Without what empires think of each other: that has a list of its own. */
    public static List<EffectRow> all(GameData game, Codex codex) {
        return game.things().byKey().values().stream().filter(Thing::listed).map(Thing::ref)
                .filter(ref -> ref.kind() == Kind.ABILITY || ref.kind() == Kind.STATUS)
                .flatMap(ref -> codex.find(ref.key()).stream())
                .filter(entry -> entry.status().filter(status -> status.on() == Status.On.PUBLIC_OPINION).isEmpty())
                .map(entry -> of(entry, game.codex().does().getOrDefault(entry.ref(), Set.of())))
                .sorted(comparing(EffectRow::group).thenComparing(EffectRow::ref, Ref.BY_NAME)).toList();
    }

    private static EffectRow of(Entry entry, Set<Does> does) {
        Map<String, Integer> who = Stream.concat(entry.whoHas().stream().flatMap(List::stream).map(Owner::ref),
                        entry.broughtBy().stream().flatMap(List::stream).flatMap(EffectRow::everybodyIn)).distinct()
                .collect(groupingBy(ref -> ref.kind().toString(), TreeMap::new, summingInt(_ -> 1)));
        Set<Lasts> lasts = entry.broughtBy().stream().flatMap(List::stream).flatMap(cause -> cause.lasts().stream())
                .collect(toCollection(TreeSet::new));
        boolean endsEarlier = !lasts.isEmpty() && entry.status().flatMap(Status::ends).isPresent();
        return new EffectRow(entry.ref(), Group.of(entry), entry.status().filter(status -> !status.good()).isPresent(),
                entry.status().flatMap(Status::turns), Optional.of(lasts).filter(not(Set::isEmpty)), endsEarlier, entry.text(), entry.onlyADraft(),
                entry.effects(), entry.never(), Optional.of(does).filter(not(Set::isEmpty)),
                Optional.of(who).filter(not(Map::isEmpty)), entry.status().filter(Status::setByTheGame).isPresent(), entry.origin());
    }

    private static Stream<Ref> everybodyIn(Cause cause) {
        return Stream.concat(Stream.of(cause.by()), cause.who().stream().flatMap(List::stream).map(Owner::ref));
    }
}
