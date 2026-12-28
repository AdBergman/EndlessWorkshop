package ewshop.atelier;

import static java.util.Comparator.comparing;
import static java.util.stream.Collectors.collectingAndThen;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toCollection;
import static java.util.stream.Collectors.toList;

import ewshop.atelier.RuleNumbers.Change;
import ewshop.atelier.RuleNumbers.Operation;
import ewshop.core.Approval;
import ewshop.core.Approval.Amount;
import ewshop.core.Approval.CapChange;
import ewshop.core.Approval.CityCap;
import ewshop.core.Approval.ForATime;
import ewshop.core.Approval.Loss;
import ewshop.core.Approval.Share;
import ewshop.core.Approval.Step;
import ewshop.core.Approval.Vocation;
import ewshop.core.EffectLine;
import ewshop.core.EffectLine.How;
import ewshop.core.Kind;
import ewshop.core.Ref;
import ewshop.core.Things;
import ewshop.core.Yield;
import ewshop.core.quest.Outcome;
import ewshop.core.quest.Outcome.Sort;
import ewshop.core.quest.Quests;
import java.math.BigDecimal;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;
import java.util.function.Function;
import java.util.function.Supplier;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** Reads what Approval is good for, and everything the file knows that takes some. */
final class ApprovalReader {
    private static final String OF_A_CITY = "SettlementApprovalDefinition";
    private static final String OF_AN_EMPIRE = "EmpireApprovalDefinition";
    private static final String STEPS = """
            SELECT range.category AS scale, names.title, range.value ->> '$.from' AS starts, range.value ->> '$.to' AS ends,
                effect.to_path AS effect
            FROM derived_fields range JOIN names ON names.path = range.path
            LEFT JOIN edges effect ON effect.from_path = range.path AND effect.proof = 'proven' AND effect.json_pointer LIKE '/DescriptorReferences/%'
            WHERE range.field = 'valueRange' AND range.category IN ('SettlementApprovalDefinition', 'EmpireApprovalDefinition')
            ORDER BY starts
            """;

    private static final String VOCATIONS = """
            SELECT kind.path, names.title, effect.to_path AS effect FROM records kind JOIN names ON names.path = kind.path
            JOIN edges effect ON effect.from_path = kind.path AND effect.proof = 'proven' AND effect.json_pointer LIKE '/BaseDescriptors/%'
            WHERE kind.category = 'PopulationCategoryDefinition' ORDER BY kind.path, effect.id
            """;
    private static final String WITHOUT_ROOM = "PopulationCategoryDefinition/PopulationCategory_Homeless.json";

    /** Every effect that changes the City Cap, and what has it. A gauge hangs on the affinity of a faction. */
    private static final String CITY_CAP = """
            SELECT giver.from_path AS path, giver.to_path AS effect, era.value ->> '$.era' AS era, gauge.from_path AS affinity,
                iif(gauge.from_path IS NULL, NULL, names.title) AS gauge
            FROM derived_fields lines JOIN edges giver ON giver.to_path = lines.path
            LEFT JOIN derived_fields era ON era.path = giver.from_path AND era.field = 'eraEffect'
            LEFT JOIN edges gauge ON gauge.to_path = giver.from_path AND gauge.to_category = 'EmpireFactionGaugeDefinition' AND gauge.proof = 'proven'
            LEFT JOIN names ON names.path = giver.from_path
            WHERE lines.field = 'tooltipLines' AND EXISTS (SELECT 1 FROM json_each(lines.value) line WHERE line.value ->> '$.key' = 'CityCap')
                AND giver.proof = 'proven' AND giver.json_pointer LIKE '/serializationData/%' AND coalesce(era.value ->> '$.used', 1)
            GROUP BY giver.from_path, giver.to_path ORDER BY era.value ->> '$.era', giver.from_path
            """;

    /** What every empire of a player has. */
    private static final String EMPIRE = "EmpireTypeDescriptors/Tag_Empire_Major.json";
    private static final String CAP = "CityCap";
    /** The first City too many costs one amount, and each further one another: min(20 × above, 20) + 40 × (above - 1), and never below 0. */
    private static final String TOO_MANY_CITIES = "[10,9,2,10,7,10,9,10,1,2,10,6,0]";
    /** The game has no word for "without end": it adds a thousand. */
    private static final int WITHOUT_END = 1000;

    private static final Map<String, Yield.Kind> OF_A_STEP = Map.of("FoodGain", Yield.Kind.FOOD, "IndustryGain", Yield.Kind.INDUSTRY,
            "MoneyNet", Yield.Kind.DUST, "ResearchNet", Yield.Kind.SCIENCE, "InfluenceNet", Yield.Kind.INFLUENCE);
    private static final Map<String, Yield.Kind> OF_A_PERSON = Map.of("FoodPerPopulation", Yield.Kind.FOOD,
            "IndustryPerPopulation", Yield.Kind.INDUSTRY, "MoneyPerPopulation", Yield.Kind.DUST, "SciencePerPopulation", Yield.Kind.SCIENCE,
            "InfluencePerPopulation", Yield.Kind.INFLUENCE, "ApprovalPerPopulation", Yield.Kind.APPROVAL);

    private static final Set<Kind> TAKE_SOME = Set.of(Kind.IMPROVEMENT, Kind.POPULATION, Kind.COUNCILOR_EFFECT);

    private record StepRow(String scale, String title, int starts, int ends, @Nullable String effect) {}

    private record VocationRow(String path, String title, String effect) {}

    private record Giver(String path, String effect, @Nullable Integer era, @Nullable String affinity, @Nullable String gauge) {}

    private final Export export;
    private final Catalogue catalogue;
    private final RichText texts;
    private final Factions factions;
    private final YieldReader yields;
    private final RuleNumbers numbers;

    ApprovalReader(Export export, Catalogue catalogue, RichText texts, Factions factions, YieldReader yields) {
        export.needs("valueRange");
        this.export = export;
        this.catalogue = catalogue;
        this.texts = texts;
        this.factions = factions;
        this.yields = yields;
        numbers = new RuleNumbers(export);
    }

    Approval read(Things things, Quests quests) {
        return new Approval(whole(numbers.added(EMPIRE, "BaseSettlementApproval")), all(OF_A_CITY, "steps of Approval", this::steps),
                all(WITHOUT_ROOM, "Vocations", this::vocations), cityCap(), losses(things), fromEvents(quests));
    }

    /** Some of them would look like all of them. */
    private <T> List<T> all(String path, String what, Supplier<List<T>> reading) {
        Optional<List<T>> found = export.bad().leaveOutIfBad(path, what, reading);
        found.ifPresent(all -> export.bad().reportIfNone(what, all.stream()));
        return found.orElse(List.of());
    }

    private List<Step> steps() {
        Map<String, Map<StepRow, List<Share>>> scales = new LinkedHashMap<>();
        export.sql(STEPS).query(StepRow.class).stream().forEach(row -> scales.computeIfAbsent(row.scale, _ -> new LinkedHashMap<>())
                .put(row, row.effect == null ? List.of() : shares(row.effect)));
        Map<StepRow, List<Share>> inEmpire = scales.getOrDefault(OF_AN_EMPIRE, Map.of());
        return scales.getOrDefault(OF_A_CITY, Map.of()).entrySet().stream().map(step -> {
            StepRow row = step.getKey();
            List<Share> forEmpire = inEmpire.entrySet().stream().filter(other -> isSameStep(row, other.getKey())).map(Map.Entry::getValue).findFirst()
                    .orElseThrow(() -> new IllegalStateException("an empire has other steps than a City"));
            return new Step(texts.plain(row.title).orElseThrow(), row.starts, row.ends, step.getValue(), forEmpire);
        }).toList();
    }

    private static boolean isSameStep(StepRow one, StepRow other) {
        return one.title.equals(other.title) && one.starts == other.starts && one.ends == other.ends;
    }

    private List<Share> shares(String effect) {
        return numbers.changes(effect).stream().map(change -> new Share(Optional.ofNullable(OF_A_STEP.get(change.property()))
                        .orElseThrow(() -> unknown(change)), whole(always(change, Change::share).movePointRight(2))))
                .filter(share -> share.percent() != 0).toList();
    }

    private List<Vocation> vocations() {
        Map<String, List<VocationRow>> rows = export.sql(VOCATIONS).query(VocationRow.class).stream()
                .collect(groupingBy(VocationRow::path, LinkedHashMap::new, toList()));
        return rows.entrySet().stream().map(kind -> new Vocation(texts.plain(kind.getValue().getFirst().title).orElseThrow(),
                kind.getKey().equals(WITHOUT_ROOM), kind.getValue().stream().flatMap(row -> numbers.changes(row.effect).stream())
                .filter(change -> OF_A_PERSON.containsKey(change.property()))
                .map(change -> new Amount(OF_A_PERSON.get(change.property()), whole(always(change, Change::added)))).toList())).toList();
    }

    private static BigDecimal always(Change change, Function<Change, Optional<BigDecimal>> amount) {
        return amount.apply(change).filter(_ -> change.onlyIf() == null).orElseThrow(() -> unknown(change));
    }

    private static IllegalStateException unknown(Change change) {
        return new IllegalStateException("has a rule that the site cannot read: " + change);
    }

    private CityCap cityCap() {
        Optional<List<BigDecimal>> rule = numbers.ofRule(EMPIRE, "ApprovalMalusFromOverExpension", Operation.ADDS, TOO_MANY_CITIES);
        Optional<List<BigDecimal>> tooMany = rule
                .filter(all -> all.get(0).equals(all.get(1)) && all.get(3).intValue() == 1 && all.get(4).signum() == 0);
        if (rule.isPresent() && tooMany.isEmpty()) {
            export.bad().report("Too many Cities cost Approval in another way than the site knows: " + rule.get());
        }
        List<CapChange> changes = export.sql(CITY_CAP).query(Giver.class).stream().filter(giver -> !giver.effect.equals(EMPIRE))
                .flatMap(giver -> export.bad().leaveOutIfBad(giver.path, "change of the City Cap", () -> capChange(giver)).stream())
                .flatMap(Optional::stream).toList();
        export.bad().reportIfNone("change of the City Cap", changes.stream());
        return new CityCap(whole(numbers.added(EMPIRE, CAP)), whole(tooMany.map(all -> all.get(0))), whole(tooMany.map(all -> all.get(2))), changes);
    }

    /** @return empty for a trait that only a faction made by a player can have */
    private Optional<CapChange> capChange(Giver giver) {
        Optional<Ref> page = catalogue.at(giver.path);
        Optional<Ref> deed = page.filter(ref -> ref.kind() == Kind.DEED);
        List<String> onlyFor = factions.withTrait(giver.affinity != null ? giver.affinity : giver.path);
        boolean isForEverybody = giver.era != null || deed.isPresent();
        if (!isForEverybody && onlyFor.isEmpty()) {
            if (page.filter(ref -> ref.kind() == Kind.TRAIT).isPresent()) {
                return Optional.empty();
            }
            throw new IllegalStateException("does not say who gets it");
        }
        Change change = numbers.changes(giver.effect).stream().filter(one -> one.property().equals(CAP)).findFirst().orElseThrow();
        Optional<Integer> most = change.atMost().map(ApprovalReader::whole);
        int amount = whole(always(change, one -> one.atMost().or(one::added)));
        Optional<Integer> adds = Optional.of(amount).filter(_ -> most.isEmpty() && amount < WITHOUT_END);
        return Optional.of(new CapChange(adds, most, Optional.ofNullable(giver.era), deed, texts.plain(giver.gauge), onlyFor.stream().sorted().map(catalogue::withKey).toList()));
    }

    private static List<Loss> losses(Things things) {
        return things.byKey().values().stream().filter(thing -> thing.listed() && TAKE_SOME.contains(thing.ref().kind()))
                .map(thing -> new Loss(thing.ref(), thing.effects().stream().filter(ApprovalReader::takesSome).toList()))
                .filter(loss -> !loss.lines().isEmpty()).sorted(comparing(Loss::by, comparing(Ref::kind).thenComparing(Ref.BY_NAME))).toList();
    }

    private static boolean takesSome(EffectLine line) {
        return line.change().filter(change -> change.how() == How.TAKES && change.of().contains(Yield.Kind.APPROVAL)).isPresent();
    }

    private List<ForATime> fromEvents(Quests quests) {
        Map<Integer, Set<Integer>> amounts = quests.events().stream().flatMap(event -> event.answers().stream())
                .flatMap(answer -> answer.gives().shown().stream()).filter(outcome -> outcome.sort() == Sort.STATUS && outcome.turns().isPresent())
                .collect(groupingBy(outcome -> outcome.turns().orElseThrow(), TreeMap::new,
                        collectingAndThen(mapping(this::lossesOf, toList()), all -> all.stream().flatMap(List::stream)
                                .collect(toCollection(() -> new TreeSet<Integer>(Comparator.reverseOrder()))))));
        return amounts.entrySet().stream().filter(time -> !time.getValue().isEmpty())
                .map(time -> new ForATime(time.getKey(), List.copyOf(time.getValue()))).toList();
    }

    private List<Integer> lossesOf(Outcome status) {
        return status.does().stream().filter(ApprovalReader::takesSome).flatMap(line -> yields.changesIn(line, List.of()).stream())
                .filter(change -> change.of() == Yield.Kind.APPROVAL).flatMap(change -> change.amount().stream()).toList();
    }

    private static @Nullable Integer whole(Optional<BigDecimal> number) {
        return number.map(ApprovalReader::whole).orElse(null);
    }

    private static int whole(BigDecimal number) {
        return number.intValueExact();
    }
}
