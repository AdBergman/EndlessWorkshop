package ewshop.application.hint;

import static ewshop.domain.InWords.aFew;
import static ewshop.application.hint.Own.sentence;
import static ewshop.application.hint.Own.under;
import static java.util.function.Predicate.not;
import static java.util.stream.Collectors.joining;

import ewshop.application.codex.Codex;
import ewshop.application.codex.Entry;
import ewshop.application.codex.Entry.Brought;
import ewshop.application.codex.Entry.Cause;
import ewshop.application.codex.Entry.Same;
import ewshop.application.codex.Owner;
import ewshop.application.heading.KindNames;
import ewshop.domain.EffectLine;
import ewshop.domain.GameData;
import ewshop.domain.InWords;
import ewshop.domain.Kind;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import ewshop.domain.Thing;
import ewshop.domain.Things;
import ewshop.domain.codex.Status;
import java.util.EnumSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.function.Predicate;
import java.util.stream.Stream;

/** Puts the hint of a thing together, from its entry in the Codex and from its record. */
public final class Hints {
    private static final int MOST_LINES = 6;
    /** What the game says about these is a tale, also where it does not mark it as one. */
    private static final Set<Kind> ONLY_TOLD = EnumSet.of(Kind.EQUIPMENT, Kind.ERA_EFFECT, Kind.HERO, Kind.MINOR_FACTION, Kind.NOTABLE, Kind.QUEST,
            Kind.VICTORY_PATH);
    /** Whoever rests on one of these sees who has it. So that is said only where nobody knows what it does. */
    private static final Set<Kind> SEEN_ON_ITS_OWNER = EnumSet.of(Kind.ABILITY, Kind.BATTLE_SKILL, Kind.TRAIT, Kind.UNIT_CLASS);
    /** These come with a thing at once. All others can be built, researched or done from then on. */
    private static final Set<Kind> ONLY_BROUGHT = EnumSet.of(Kind.ABILITY, Kind.STATUS, Kind.TRAIT);

    private final Things things;
    private final Codex codex;
    private final Records records;

    private Hints(Things things, Codex codex, Records records) {
        this.things = things;
        this.codex = codex;
        this.records = records;
    }

    public static Hints of(GameData game, Codex codex) {
        return new Hints(game.things(), codex, new Records(game));
    }

    public Optional<Hint> find(String key) {
        return codex.find(key).map(this::of);
    }

    private Hint of(Entry entry) {
        Own own = records.of(entry.ref());
        List<EffectLine> does = Stream.of(own.first(), does(entry, own), rulesOf(entry)).flatMap(List::stream).toList();
        Optional<List<Piece>> text = textOf(entry, own).or(() -> Optional.of(entry).filter(_ -> does.isEmpty()).flatMap(this::textOfItsName));
        List<EffectLine> first = EffectLine.withoutHeadingAtTheEnd(does.stream().limit(MOST_LINES).toList());
        boolean isAnswered = !does.isEmpty() || text.isPresent();
        String is = Stream.of(Stream.of(own.kind().orElseGet(() -> KindNames.of(entry))), behindItsKind(entry), own.more().stream())
                .flatMap(words -> words).collect(joining(", "));
        return new Hint(entry.ref(), is, entry.faction(), text, first, entry.never(), own.from().or(() -> from(entry, isAnswered)));
    }

    private Stream<String> behindItsKind(Entry entry) {
        Optional<Status> status = entry.status();
        return Stream.of(turns(entry).map(InWords::turns), status.filter(Status::inBattle).map(_ -> "in battle"), entry.era().map(era -> "Era " + era),
                things.find(entry.ref().key()).flatMap(Thing::levelOf).map(first -> "a higher level of " + first.name()), entry.councilor(),
                Optional.of("not in the standard game").filter(_ -> entry.notInTheStandardGame())).flatMap(Optional::stream);
    }

    /** What gives a status often says how long, and mostly all of them say the same. */
    private static Optional<Integer> turns(Entry entry) {
        List<Optional<Integer>> given = causes(entry).map(Cause::turns).distinct().toList();
        return entry.status().flatMap(Status::turns).or(() -> given.size() == 1 ? given.getFirst() : Optional.empty());
    }

    private static Stream<Cause> causes(Entry entry) {
        return entry.broughtBy().stream().flatMap(List::stream);
    }

    private static Optional<List<Piece>> textOf(Entry entry, Own own) {
        boolean isATale = ONLY_TOLD.contains(entry.ref().kind()) || entry.ref().kind() == Kind.RESOURCE && own != Own.NOTHING;
        return entry.text().filter(_ -> !isATale);
    }

    private List<EffectLine> does(Entry entry, Own own) {
        // The lines of a resource are those of its Booster, and only its record says so.
        return entry.effects().filter(_ -> entry.ref().kind() != Kind.RESOURCE || own.first().isEmpty())
                .or(() -> Optional.of(own.instead()).filter(not(List::isEmpty))).orElseGet(() -> brings(entry));
    }

    /** Without lines of its own, what it brings is all that it does. */
    private static List<EffectLine> brings(Entry entry) {
        List<Brought> brings = entry.brings().orElse(List.of());
        if (entry.ref().kind() == Kind.NOTABLE) {
            return brings.stream().filter(one -> one.ref().kind() == Kind.COUNCILOR_EFFECT)
                    .flatMap(one -> under("In the Council", one.effects().orElse(List.of())).stream()).toList();
        }
        if (entry.text().isPresent() && entry.ref().kind() != Kind.ERA_EFFECT) {
            return List.of();
        }
        List<EffectLine> explained = brings.stream().flatMap(one -> under("Brings " + one.ref().name(), one.effects().orElse(List.of())).stream()).toList();
        if (!explained.isEmpty()) {
            return explained;
        }
        List<String> has = names(brings.stream().map(Brought::ref).filter(one -> ONLY_BROUGHT.contains(one.kind())));
        List<String> opens = names(Stream.concat(brings.stream().map(Brought::ref).filter(one -> !ONLY_BROUGHT.contains(one.kind())),
                entry.neededBy().stream().flatMap(List::stream)));
        return Stream.concat(sentence("Brings", aFew(has)).stream(), sentence("Unlocks", aFew(opens)).stream()).toList();
    }

    /** A rule of battle without lines is the one that makes the status of its name work. */
    private List<EffectLine> rulesOf(Entry entry) {
        return !entry.ruleOfBattle() || entry.effects().isPresent() || entry.brings().isPresent() ? List.of()
                : ofItsName(entry, Kind.STATUS).map(Thing::effects).findFirst().orElse(List.of());
    }

    private static List<String> names(Stream<Ref> things) {
        return things.map(Ref::name).distinct().toList();
    }

    /** The game explains some things only as a word of the same name, in a trait, or with the action that brings them. */
    private Optional<List<Piece>> textOfItsName(Entry entry) {
        return Stream.of(Kind.TERM, Kind.TRAIT, Kind.FACTION_ACTION).flatMap(kind -> ofItsName(entry, kind))
                .flatMap(other -> saidBy(other).stream()).findFirst();
    }

    private Stream<Thing> ofItsName(Entry entry, Kind kind) {
        return entry.sameName().stream().flatMap(List::stream).map(Same::ref).filter(other -> other.kind() == kind)
                .flatMap(other -> things.find(other.key()).stream());
    }

    private static Optional<List<Piece>> saidBy(Thing thing) {
        return thing.text().filter(text -> !thing.lore().equals(Optional.of(text)));
    }

    private static Optional<String> from(Entry entry, boolean isAnswered) {
        Predicate<Ref> isOther = one -> !one.name().equals(entry.ref().name()) && !entry.faction().equals(Optional.of(one));
        Optional<String> given = WhereFrom.things("From", causes(entry).map(Cause::by).filter(isOther));
        if (given.isPresent() || isAnswered && SEEN_ON_ITS_OWNER.contains(entry.ref().kind())) {
            return given;
        }
        List<Ref> owners = entry.whoHas().stream().flatMap(List::stream).map(Owner::ref).filter(isOther).toList();
        return entry.ruleOfBattle() ? Optional.of("The game applies it to every Unit in a Battle.") : WhereFrom.owners(owners);
    }
}
