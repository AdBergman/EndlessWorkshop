package ewshop.application.codex;

import static java.util.Comparator.comparing;
import static java.util.function.Predicate.not;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.joining;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toList;
import static java.util.stream.Collectors.toSet;

import ewshop.application.codex.Entry.Asking;
import ewshop.application.codex.Entry.Brought;
import ewshop.application.codex.Entry.Cause;
import ewshop.application.codex.Entry.Origin;
import ewshop.application.codex.Entry.Same;
import ewshop.domain.EffectLine;
import ewshop.domain.GameData;
import ewshop.domain.Kind;
import ewshop.domain.LinkedNames;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import ewshop.domain.Thing;
import ewshop.domain.Things;
import ewshop.domain.codex.AsTheGameHasIt;
import ewshop.domain.codex.Consequences;
import ewshop.domain.codex.Facts;
import ewshop.domain.codex.Relation;
import ewshop.domain.codex.Relation.Way;
import ewshop.domain.codex.Status;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Pattern;
import java.util.stream.Stream;

/** Puts together what the Codex says about a thing: what the thing says itself, and what all others have to do with it. */
final class EntryWriter {
    private static final Pattern END_OF_SENTENCE = Pattern.compile("(?<=[.!?])\\s+");

    /** Of these a player asks where they come from, so the entry also says it when nothing gives them. */
    private static final Set<Kind> COMES_FROM_SOMEWHERE = EnumSet.of(Kind.ABILITY, Kind.COST_MODIFIER, Kind.NOTABLE, Kind.STATUS,
            Kind.TRAIT);

    /** Where one of these brings something, a player asks who has that one. */
    private static final Set<Kind> HELD = EnumSet.of(Kind.ABILITY, Kind.TRAIT);

    /** They have a page, and it says who has them, what gives them and what they give. */
    private static final Set<Kind> WITH_A_PAGE = EnumSet.of(Kind.DISTRICT, Kind.EQUIPMENT, Kind.EXTRACTOR, Kind.HERO, Kind.HERO_SKILL,
            Kind.HERO_SKILL_TREE, Kind.IMPROVEMENT, Kind.MAJOR_FACTION, Kind.MINOR_FACTION, Kind.NARRATIVE_EVENT, Kind.QUEST, Kind.RESOURCE,
            Kind.TECHNOLOGY, Kind.TREATY, Kind.UNIT);

    /** Nothing else says what these do, so what brings them does. */
    private static final Set<Kind> EXPLAINED_WHERE_NAMED = EnumSet.of(Kind.ABILITY, Kind.COUNCILOR_EFFECT, Kind.PARTNER_EFFECT, Kind.STATUS,
            Kind.TRAIT);

    /** What a player meets most stands first. */
    private static final List<Kind> FIRST = List.of(Kind.UNIT_CLASS, Kind.UNIT, Kind.ABILITY, Kind.HERO, Kind.HERO_SKILL, Kind.EQUIPMENT,
            Kind.MAJOR_FACTION, Kind.MINOR_FACTION);
    private static final Comparator<Ref> IN_ORDER = comparing((Ref ref) -> FIRST.contains(ref.kind()) ? FIRST.indexOf(ref.kind()) : FIRST.size())
            .thenComparing(Ref::kind).thenComparing(Ref.BY_NAME);

    private final Things things;
    private final Facts facts;
    private final Map<Ref, People> people;
    private final Map<Ref, List<Relation>> about;
    private final Map<Ref, List<Relation>> from;
    private final Map<Ref, List<Ref>> withoutEffect;
    private final Map<Ref, Set<Ref>> namedIn = new HashMap<>();
    private final Map<String, List<Thing>> byName;

    EntryWriter(GameData game) {
        things = game.things();
        facts = game.codex();
        people = People.of(game);
        List<Relation> relations = relations(game);
        about = relations.stream().collect(groupingBy(Relation::of));
        from = relations.stream().collect(groupingBy(Relation::by));
        withoutEffect = withoutEffect();
        List<Thing> listed = things.byKey().values().stream().filter(Thing::listed).sorted(comparing(Thing::ref, IN_ORDER)).toList();
        byName = listed.stream().filter(thing -> thing.levelOf().isEmpty()).collect(groupingBy(thing -> thing.ref().name()));
        listed.forEach(thing -> termsIn(thing).filter(term -> !term.equals(thing.ref()))
                .forEach(term -> namedIn.computeIfAbsent(term, _ -> new LinkedHashSet<>()).add(thing.ref())));
    }

    /** An ability that no list has counts where somebody has it. */
    private List<Relation> relations(GameData game) {
        List<Relation> all = Stream.concat(facts.relations().stream(), Consequences.of(game)).distinct().toList();
        Set<Ref> held = all.stream().filter(one -> one.way() == Way.HAS).map(Relation::of).collect(toSet());
        return all.stream().filter(one -> held.contains(one.by()) || things.find(one.by().key()).filter(Thing::listed).isPresent()).toList();
    }

    private Map<Ref, List<Ref>> withoutEffect() {
        return facts.statuses().entrySet().stream().flatMap(status ->
                        Stream.of(status.getValue().noEffectWhile(), status.getValue().immuneWith()).flatMap(Optional::stream).flatMap(List::stream)
                                .map(other -> Map.entry(other, status.getKey())))
                .collect(groupingBy(Map.Entry::getKey, mapping(Map.Entry::getValue, toList())));
    }

    private static Stream<Ref> termsIn(Thing thing) {
        return Stream.concat(thing.text().stream(), thing.effects().stream().map(EffectLine::text)).flatMap(List::stream)
                .flatMap(piece -> piece.link().stream()).filter(link -> link.kind() == Kind.TERM);
    }

    Entry write(Thing thing) {
        Ref ref = thing.ref();
        boolean hasAPage = WITH_A_PAGE.contains(ref.kind());
        List<Relation> toIt = hasAPage ? List.of() : about.getOrDefault(ref, List.of());
        List<Relation> fromIt = hasAPage ? List.of() : from.getOrDefault(ref, List.of());
        Optional<Status> status = Optional.ofNullable(facts.statuses().get(ref));
        Optional<AsTheGameHasIt> inTheGame = Optional.ofNullable(facts.inTheGame().get(ref));
        return Entry.builder().ref(ref).faction(thing.faction())
                .text(textOf(thing))
                .alsoCalled(inTheGame.flatMap(AsTheGameHasIt::alsoCalled))
                .outOfDate(inTheGame.flatMap(AsTheGameHasIt::glossary))
                .onlyADraft(isOnlyADraft(thing))
                .effects(some(withLinksToStatuses(thing)))
                .never(thing.neverHappens())
                .lore(thing.lore())
                .status(status)
                .active(Optional.ofNullable(facts.actives().get(ref)))
                .people(Optional.ofNullable(people.get(ref)))
                .councilor(councilor(ref, fromIt))
                .points(Optional.ofNullable(facts.points().get(ref)))
                .era(Optional.ofNullable(facts.eras().get(ref)))
                .ruleOfBattle(facts.rulesOfBattle().contains(ref))
                .notInTheStandardGame(facts.notInTheStandardGame().contains(ref))
                .whoHas(some(owners(toIt)))
                .council(Optional.ofNullable(facts.council().get(ref)))
                .broughtBy(some(causes(toIt, Way.GIVES)))
                .spreadBy(some(causes(toIt, Way.SPREADS)))
                .origin(origin(ref, status, toIt))
                .takenAwayBy(some(causes(toIt, Way.TAKES_AWAY)))
                .brings(some(brings(fromIt, by(toIt, Way.NEEDS))))
                .neededBy(some(by(toIt, Way.NEEDS)))
                .notWith(some(by(toIt, Way.NOT_WITH)))
                .askedForBy(some(askedForBy(toIt)))
                .takesTheEffectOf(some(inOrder(withoutEffect.getOrDefault(ref, List.of()).stream())))
                .namedIn(some(List.copyOf(namedIn.getOrDefault(ref, Set.of()))))
                .sameName(some(sameName(thing))).build();
    }

    /** What asks for a thing with a page of its own stands here, because that page is for players. */
    Optional<InTheFiles> inTheFiles(Ref ref) {
        List<Relation> toIt = WITH_A_PAGE.contains(ref.kind()) ? about.getOrDefault(ref, List.of()) : List.of();
        var found = new InTheFiles(Optional.ofNullable(facts.values().get(ref)), some(askedForBy(toIt)));
        return Optional.of(found).filter(one -> one.values().isPresent() || one.askedForBy().isPresent());
    }

    /** What the entry names already is only worth a second word where the file has a sentence about it. */
    private List<Asking> askedForBy(List<Relation> toIt) {
        Set<Ref> named = toIt.stream().filter(one -> one.way() != Way.ASKS_FOR).map(Relation::by).collect(toSet());
        var alike = new LinkedHashMap<List<?>, List<Relation>>();
        toIt.stream().filter(one -> one.way() == Way.ASKS_FOR && (one.words().isPresent() || !named.contains(one.by())))
                .sorted(comparing((Relation one) -> one.words().isEmpty()).thenComparing(Relation::by, IN_ORDER))
                .forEach(one -> alike.computeIfAbsent(List.of(one.words(), one.words().isEmpty() && one.by().kind() == Kind.QUEST), _ -> new ArrayList<>())
                        .add(one));
        return alike.values().stream().map(all -> new Asking(all.getFirst().words(), causes(all, Way.ASKS_FOR))).toList();
    }

    /** A Notable has it from the effect that he brings. */
    private Optional<String> councilor(Ref ref, List<Relation> fromIt) {
        Stream<Ref> brought = ref.kind() == Kind.NOTABLE ? fromIt.stream().map(Relation::of) : Stream.of();
        return Stream.concat(Stream.of(ref), brought).flatMap(effect -> Stream.ofNullable(facts.councilors().get(effect.key()))).findFirst();
    }

    private static Optional<List<Piece>> textOf(Thing thing) {
        return thing.text().filter(text -> !thing.lore().equals(Optional.of(text)));
    }

    private List<EffectLine> withLinksToStatuses(Thing thing) {
        List<Relation> relations = from.getOrDefault(thing.ref(), List.of());
        return new LinkedNames(relations.stream().map(Relation::of).filter(ref -> ref.kind() == Kind.STATUS).toList()).in(thing.effects());
    }

    /** Empty where the entry says what gives it, or why nothing has to. */
    private Optional<Origin> origin(Ref ref, Optional<Status> status, List<Relation> toIt) {
        boolean isGiven = toIt.stream().anyMatch(one -> one.way() == Way.HAS || one.way() == Way.GIVES);
        if (!COMES_FROM_SOMEWHERE.contains(ref.kind()) || isGiven || facts.points().containsKey(ref) || facts.rulesOfBattle().contains(ref)
                || status.filter(Status::setByTheGame).isPresent()) {
            return Optional.empty();
        }
        return Optional.of(facts.named().contains(ref) ? Origin.NOT_KNOWN : Origin.NOTHING);
    }

    private static List<Ref> by(List<Relation> relations, Way way) {
        return inOrder(relations.stream().filter(one -> one.way() == way).map(Relation::by));
    }

    private List<Owner> owners(List<Relation> toIt) {
        return by(toIt, Way.HAS).stream().map(ref -> Owner.of(ref, things.find(ref.key()).flatMap(Thing::faction))).toList();
    }

    private List<Cause> causes(List<Relation> relations, Way way) {
        return relations.stream().filter(one -> one.way() == way).sorted(comparing(Relation::by, IN_ORDER)).map(this::cause).distinct().toList();
    }

    private Cause cause(Relation one) {
        boolean isHeld = HELD.contains(one.by().kind());
        List<Relation> toIt = isHeld ? about.getOrDefault(one.by(), List.of()) : List.of();
        return new Cause(one.by(), one.answer(), one.stance(), one.when(), some(one.reaches()), one.lasts(), one.turns(), one.forGood(),
                one.notAlways(), some(owners(toIt)), isHeld ? origin(one.by(), Optional.empty(), toIt) : Optional.empty(),
                facts.rulesOfBattle().contains(one.by()));
    }

    /** Without what asks for it: a trait that opens a District is what the District needs. */
    private List<Brought> brings(List<Relation> fromIt, List<Ref> asking) {
        Set<Ref> given = fromIt.stream().filter(one -> one.way() == Way.GIVES).map(Relation::of).collect(toSet());
        return fromIt.stream().filter(one -> one.way() == Way.HAS || one.way() == Way.GIVES || one.way() == Way.SPREADS && !given.contains(one.of()))
                .filter(one -> !asking.contains(one.of())).sorted(comparing(Relation::of, IN_ORDER)).map(this::brought).distinct().toList();
    }

    private Brought brought(Relation one) {
        Optional<Thing> explained = things.find(one.of().key()).filter(thing -> EXPLAINED_WHERE_NAMED.contains(thing.ref().kind()));
        List<EffectLine> does = explained.map(Thing::effects).orElse(List.of());
        return new Brought(one.of(), some(does), explained.filter(this::isOnlyADraft).isPresent(), some(one.reaches()), one.lasts(), one.way() == Way.SPREADS);
    }

    private List<Same> sameName(Thing thing) {
        Set<String> saidHere = Stream.concat(thing.effects().stream().map(EntryWriter::printed), paragraphsOf(thing).flatMap(EntryWriter::sentences))
                .collect(toSet());
        var said = new HashSet<List<Object>>();
        // Of two others that say the same, the second tells a reader nothing: the file has many actions twice, and once more as a word.
        return byName.getOrDefault(thing.ref().name(), List.of()).stream().filter(other -> !other.ref().equals(thing.ref()))
                .map(other -> same(other, saidHere))
                .filter(one -> one.says().isEmpty() || said.add(List.of(one.says(), one.faction(), one.on(), one.inBattle()))).toList();
    }

    private Same same(Thing other, Set<String> saidHere) {
        Ref ref = other.ref();
        List<EffectLine> does = firstNew(other.effects(), saidHere);
        List<EffectLine> says = does.isEmpty() ? paragraphsOf(other).filter(one -> !sentences(one).allMatch(saidHere::contains)).toList() : does;
        Optional<Status> status = Optional.ofNullable(facts.statuses().get(ref));
        List<Relation> toIt = !says.isEmpty() || WITH_A_PAGE.contains(ref.kind()) ? List.of() : about.getOrDefault(ref, List.of());
        return Same.builder().ref(ref).faction(other.faction())
                .on(status.map(Status::on)).inBattle(status.filter(Status::inBattle).isPresent())
                .says(some(says)).saysNothingElse(says.isEmpty() && saysSomething(other)).onlyADraft(isOnlyADraft(other))
                .whoHas(some(by(toIt, Way.HAS))).broughtBy(some(by(toIt, Way.GIVES)))
                .origin(says.isEmpty() ? origin(ref, status, toIt) : Optional.empty()).build();
    }

    private boolean isOnlyADraft(Thing thing) {
        return facts.drafts().contains(thing.ref()) && !saysSomething(thing) && thing.never().isEmpty();
    }

    private static boolean saysSomething(Thing thing) {
        return !thing.effects().isEmpty() || textOf(thing).isPresent();
    }

    /** A line for each: two texts often have only some of them in common. */
    private static Stream<EffectLine> paragraphsOf(Thing thing) {
        var all = new ArrayList<List<Piece>>(List.of(new ArrayList<>()));
        for (Piece piece : textOf(thing).orElse(List.of())) {
            String[] parts = piece.text().orElse("").split("\n", -1);
            all.getLast().add(piece.withText(piece.text().map(_ -> parts[0])));
            for (String next : List.of(parts).subList(1, parts.length)) {
                all.add(new ArrayList<>(List.of(new Piece(Optional.of(next), Optional.empty(), piece.link(), piece.bold(), piece.italic()))));
            }
        }
        return all.stream().map(text -> new EffectLine(text, false, Optional.empty())).filter(line -> !printed(line).isBlank());
    }

    private static Stream<String> sentences(EffectLine paragraph) {
        return END_OF_SENTENCE.splitAsStream(printed(paragraph).strip());
    }

    /** Two skills often begin with the same condition, "When using this Active Skill:", and only then differ. */
    private static List<EffectLine> firstNew(List<EffectLine> lines, Set<String> saidHere) {
        int first = 0;
        while (first < lines.size() && saidHere.contains(printed(lines.get(first)))) {
            first++;
        }
        List<EffectLine> rest = lines.subList(first, lines.size());
        boolean isHeading = rest.size() > 1 && rest.getFirst().endsWithColon();
        return isHeading ? rest.subList(0, 2) : rest.stream().limit(1).map(EffectLine::onItsOwn).toList();
    }

    /** The same words with another amount in them, or with another one behind them, are not the same line. */
    private static String printed(EffectLine line) {
        return line.text().stream().map(piece -> piece.icon().orElse("") + piece.text().orElse("")).collect(joining())
                + line.really().map(EffectLine.Amount::amount).orElse("");
    }

    private static List<Ref> inOrder(Stream<Ref> refs) {
        return refs.distinct().sorted(IN_ORDER).toList();
    }

    private static <T> Optional<List<T>> some(List<T> all) {
        return Optional.of(all).filter(not(List::isEmpty));
    }
}
