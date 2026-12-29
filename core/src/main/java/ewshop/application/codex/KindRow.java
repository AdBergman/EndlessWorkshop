package ewshop.application.codex;

import static java.util.function.Function.identity;
import static java.util.function.Predicate.not;

import ewshop.application.codex.Entry.Brought;
import ewshop.application.codex.Entry.Cause;
import ewshop.domain.EffectLine;
import ewshop.domain.Kind;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import ewshop.domain.codex.Status;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Stream;

/**
 * A row in the list of a kind that has no page but the Codex, such as the traits. Its entry says all of it.
 *
 * @param onlyFor   who has a power, where it is more than one faction. Then no single one stands there
 * @param points    what a trait costs in a faction that the player puts together
 * @param era       that an Era effect comes with
 * @param councilor what a Notable or an effect in the Council is there
 * @param turns     how long an empire keeps this opinion
 * @param brings    what comes with it, only where the game has no line about what it does itself
 * @param from      the first of those that have it or give it, besides its faction
 * @param more      how many others do. Empty for none
 * @param origin    why nobody stands there
 * @param saysAll   its entry has nothing besides but the values for who makes mods, so there is nothing to open under it
 */
public record KindRow(Ref ref, Optional<Ref> faction, Optional<List<Ref>> onlyFor, Optional<Integer> points, Optional<Integer> era, Optional<String> councilor,
                      Optional<Integer> turns, Optional<List<Piece>> text, Optional<List<EffectLine>> effects, Optional<List<Ref>> brings,
                      Optional<List<Ref>> from, Optional<Integer> more, Optional<Entry.Origin> origin, boolean saysAll) {
    private static final int MOST_NAMES = 3;
    private static final Set<Kind> ACTIONS = Set.of(Kind.ACTION, Kind.CONSTRUCTION_ACTION, Kind.FACTION_ACTION);

    /** A second thing of the same name tells a reader nothing. */
    private record Named(Kind kind, String name) {
        static Named of(Ref ref) {
            return new Named(ref.kind(), ref.name());
        }
    }

    public static KindRow of(Entry entry) {
        return of(entry, List.of());
    }

    /** @param having the factions that have it, if it is a power */
    public static KindRow of(Entry entry, List<Ref> having) {
        Optional<List<Ref>> onlyFor = Optional.of(having).filter(all -> all.size() > 1);
        List<Ref> from = eachOnce(Stream.concat(entry.whoHas().stream().flatMap(List::stream).map(Owner::ref),
                entry.broughtBy().stream().flatMap(List::stream).map(Cause::by)).filter(one -> entry.faction().filter(one::equals).isEmpty() && !having.contains(one)));
        Optional<List<Ref>> brings = entry.effects().isPresent() ? Optional.empty()
                : entry.brings().map(all -> eachOnce(all.stream().map(Brought::ref))).map(KindRow::first);
        return new KindRow(entry.ref(), entry.faction().filter(_ -> onlyFor.isEmpty()), onlyFor, entry.points(), entry.era(), entry.councilor(),
                entry.status().flatMap(Status::turns), entry.text(), entry.effects(), brings, Optional.of(first(from)).filter(not(List::isEmpty)),
                Optional.of(from.size() - MOST_NAMES).filter(more -> more > 0), entry.origin(),
                saysAll(entry, having, from, brings.orElse(List.of())));
    }

    private static boolean saysAll(Entry entry, List<Ref> having, List<Ref> from, List<Ref> brings) {
        List<Ref> named = Stream.of(entry.faction().stream(), having.stream(), from.stream(), brings.stream()).flatMap(identity()).toList();
        // With as many of these as a row has at most, it does not show whether they are all.
        return entry.isOnlyWordsAndNames() && from.size() <= MOST_NAMES && brings.size() < MOST_NAMES
                && named.containsAll(Owner.refs(entry.whoHas().orElse(List.of())))
                && entry.broughtBy().stream().flatMap(List::stream).map(Cause::by).allMatch(named::contains)
                && entry.brings().stream().flatMap(List::stream).map(Brought::ref).allMatch(named::contains)
                && entry.sameName().stream().flatMap(List::stream).allMatch(other -> named.contains(other.ref()) || isTwin(other, entry));
    }

    /** The file has many actions twice, word for word. The page does not name the second one either. */
    private static boolean isTwin(Entry.Same other, Entry entry) {
        return other.saysNothingElse() && ACTIONS.contains(other.ref().kind()) && ACTIONS.contains(entry.ref().kind());
    }

    private static List<Ref> eachOnce(Stream<Ref> things) {
        var there = new HashSet<Named>();
        return things.filter(thing -> there.add(Named.of(thing))).toList();
    }

    private static List<Ref> first(List<Ref> things) {
        return things.stream().limit(MOST_NAMES).toList();
    }
}
