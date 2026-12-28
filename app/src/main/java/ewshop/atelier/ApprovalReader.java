package ewshop.atelier;

import static java.util.Comparator.comparing;
import static java.util.stream.Collectors.flatMapping;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.toCollection;
import static java.util.stream.Collectors.toList;
import static java.util.stream.Collectors.toSet;

import ewshop.atelier.RuleNumbers.Change;
import ewshop.atelier.RuleNumbers.Operation;
import ewshop.core.Approval;
import ewshop.core.Approval.Amount;
import ewshop.core.Approval.CapChange;
import ewshop.core.Approval.CityCap;
import ewshop.core.Approval.ForATime;
import ewshop.core.Approval.ForFaction;
import ewshop.core.Approval.GaugeStep;
import ewshop.core.Approval.Loss;
import ewshop.core.Approval.OfFaction;
import ewshop.core.Approval.Overthrow;
import ewshop.core.Approval.OwnPeople;
import ewshop.core.Approval.Share;
import ewshop.core.Approval.Step;
import ewshop.core.Approval.Vocation;
import ewshop.core.EffectLine;
import ewshop.core.EffectLine.How;
import ewshop.core.Kind;
import ewshop.core.Ref;
import ewshop.core.Things;
import ewshop.core.Winning.Deed;
import ewshop.core.Yield;
import ewshop.core.faction.MajorFaction;
import ewshop.core.quest.Outcome;
import ewshop.core.quest.Outcome.Sort;
import ewshop.core.quest.Quests;
import java.math.BigDecimal;
import java.util.ArrayList;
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
import java.util.stream.IntStream;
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
    /** What a faction begins with, and an effect of it that changes what people give in a Vocation. */
    private static final String FOR_FACTIONS = """
            SELECT DISTINCT trait.from_path AS trait, trait.to_path AS effect FROM edges trait
            JOIN records effect ON effect.path = trait.to_path, json_each(effect.json, '$.Effects') part,
                json_each(part.value, '$.PropertyEffects') change
            WHERE trait.proof = 'proven' AND trait.json_pointer LIKE '/serializationData/%'
                AND change.value ->> '$.TargetProperty' LIKE '%PerPopulation'
                AND part.value ->> '$.Path.PropertyToFollow[1]' = 'PopulationCategories'
                AND trait.from_path IN (SELECT to_path FROM edges WHERE from_category = 'FactionDefinition' AND proof = 'proven')
            """;
    private static final String VOCATIONS_OF_ALL_CITIES = "Settlements,PopulationCategories";
    /** What the people that a faction begins with change where they work. */
    private static final String OWN_PEOPLE = """
            SELECT own.from_key AS faction, own.to_path AS people, work.to_path AS effect FROM edges own
            JOIN edges work ON work.from_path = own.to_path AND work.proof = 'proven' AND work.json_pointer LIKE '/WorkerDescriptors/%'
            WHERE own.from_category = 'FactionDefinition' AND own.proof = 'proven' AND own.json_pointer = '/Population/0/serializableElementName'
            """;
    private static final String WHERE_THEY_WORK = "PopulationCategory";

    private static final String BY_WATER = """
            SELECT DISTINCT trait.from_path AS trait, trait.to_path AS effect FROM edges trait
            JOIN records effect ON effect.path = trait.to_path, json_each(effect.json, '$.Effects') part,
                json_each(part.value, '$.Path.Validations') asked
            WHERE trait.proof = 'proven' AND trait.json_pointer LIKE '/serializationData/%'
                AND asked.value ->> '$.serializableElementName' = 'Tag_NearInlandWater'
            """;
    private static final String NEAR_WATER = "Tag_NearInlandWater";
    private static final String TILES = "Settlements,Districts,Tile";
    private static final Set<String> ALL_YIELDS = Set.of("FoodProduced", "IndustryProduced", "MoneyProduced", "ScienceProduced",
            "InfluenceProduced", "ApprovalProduced");

    /** Every effect that changes the City Cap, and what has it. A gauge hangs on the affinity of a faction. */
    private static final String CITY_CAP = """
            SELECT giver.from_path AS path, giver.to_path AS effect, era.value ->> '$.era' AS era, gauge.from_path AS affinity,
                iif(gauge.from_path IS NULL, NULL, names.title) AS gauge,
                (SELECT step.value ->> '$.threshold.value' FROM derived_links gift
                    JOIN derived_fields gives ON gives.path = gift.path AND gives.field = 'gives'
                    JOIN json_each(gives.value) step ON gift.place LIKE '$[' || step.key || '].%'
                    WHERE gift.path = giver.from_path AND gift.field = 'gives' AND gift.to_path = giver.to_path) AS at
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
    private static final String OF_EACH_CITY = "TerritoryCap";
    private static final String CITIES = "Cities";
    /** The first City too many costs one amount, and each further one another: min(20 × above, 20) + 40 × (above - 1), and never below 0. */
    private static final String TOO_MANY_CITIES = "[10,9,2,10,7,10,9,10,1,2,10,6,0]";
    /** The game has no word for "without end": it adds a thousand. */
    private static final int WITHOUT_END = 1000;

    private static final String OVERTHROW = """
            SELECT rule.path, rule.json ->> '$.TimeBeforeRevolution' AS starts, rule.json ->> '$.RevolutionDuration' AS lasts,
                rule.json ->> '$.PostRevolutionDuration' AS gives_for, during.to_path AS during, afterwards.to_path AS afterwards
            FROM edges speed JOIN records rule ON rule.path = speed.to_path
            JOIN edges during ON during.from_path = rule.path AND during.proof = 'proven'
                AND during.json_pointer = '/RevolutionEffectDescriptor/serializableElementName'
            JOIN edges afterwards ON afterwards.from_path = rule.path AND afterwards.proof = 'proven'
                AND afterwards.json_pointer = '/PostRevolutionDescriptor/serializableElementName'
            WHERE speed.from_path = 'GameSpeedDefinition/GameSpeed_Normal.json' AND speed.to_category = 'RevolutionDefinition'
                AND speed.proof = 'proven' AND starts IS NOT NULL AND lasts IS NOT NULL AND gives_for IS NOT NULL
            """;

    private static final Map<String, Yield.Kind> OF_A_STEP = Map.of("FoodGain", Yield.Kind.FOOD, "IndustryGain", Yield.Kind.INDUSTRY,
            "MoneyNet", Yield.Kind.DUST, "ResearchNet", Yield.Kind.SCIENCE, "ScienceGain", Yield.Kind.SCIENCE,
            "InfluenceNet", Yield.Kind.INFLUENCE);
    private static final Map<String, Yield.Kind> OF_A_PERSON = Map.of("FoodPerPopulation", Yield.Kind.FOOD,
            "IndustryPerPopulation", Yield.Kind.INDUSTRY, "MoneyPerPopulation", Yield.Kind.DUST, "SciencePerPopulation", Yield.Kind.SCIENCE,
            "InfluencePerPopulation", Yield.Kind.INFLUENCE, "ApprovalPerPopulation", Yield.Kind.APPROVAL);

    private static final Set<Kind> TAKE_SOME = Set.of(Kind.IMPROVEMENT, Kind.POPULATION, Kind.COUNCILOR_EFFECT, Kind.STATUS);
    /** It takes a share of all yields, which grows with the Districts that it has reached. */
    private static final String CORRUPTION = "Status_Settlement_CorruptionNegative";

    /** Of a status that comes in steps, one takes the place of another. */
    private static final String OTHER_STEPS =
            "SELECT DISTINCT to_key FROM edges WHERE from_key = :key AND to_category = from_category AND proof = 'proven'";

    private record StepRow(String scale, String title, int starts, int ends, @Nullable String effect) {}

    private record VocationRow(String path, String title, String effect) {}

    private record Trait(String trait, String effect) {}

    private record Work(String faction, String people, String effect) {}

    /** @param at the step of the gauge */
    private record Giver(String path, String effect, @Nullable Integer era, @Nullable String affinity, @Nullable String gauge,
                         @Nullable Integer at) {}

    private record OverthrowRow(String path, int starts, int lasts, int givesFor, String during, String afterwards) {}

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

    Approval read(Things things, Quests quests, List<Deed> deeds, List<MajorFaction> majorFactions) {
        List<Outcome> forATime = quests.events().stream().flatMap(event -> event.answers().stream())
                .flatMap(answer -> answer.gives().shown().stream()).filter(outcome -> outcome.sort() == Sort.STATUS && outcome.turns().isPresent())
                .toList();
        return new Approval(whole(numbers.added(EMPIRE, "BaseSettlementApproval")), all(OF_A_CITY, "steps of Approval", this::steps),
                all(WITHOUT_ROOM, "Vocations", this::vocations), cityCap(deeds, majorFactions), losses(things, forATime), fromEvents(forATime),
                overthrow(), majorFactions.stream().flatMap(ApprovalReader::fromTraits).toList(), noneByWater());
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
                .put(row, row.effect == null ? List.of() : shares(numbers.changes(row.effect).stream())));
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

    private static List<Share> shares(Stream<Change> changes) {
        return changes.map(change -> new Share(Optional.ofNullable(OF_A_STEP.get(change.property()))
                        .orElseThrow(() -> unknown(change)), whole(always(change, Change::share).movePointRight(2))))
                .filter(share -> share.percent() != 0).toList();
    }

    private List<Vocation> vocations() {
        Map<String, List<VocationRow>> rows = export.sql(VOCATIONS).query(VocationRow.class).stream()
                .collect(groupingBy(VocationRow::path, LinkedHashMap::new, toList()));
        List<Trait> traits = export.sql(FOR_FACTIONS).query(Trait.class).list();
        List<Work> people = export.sql(OWN_PEOPLE).query(Work.class).list();
        return rows.entrySet().stream().map(kind -> {
            List<VocationRow> effects = kind.getValue();
            List<Amount> each = effects.stream().flatMap(row -> numbers.changes(row.effect).stream())
                    .filter(change -> OF_A_PERSON.containsKey(change.property()))
                    .map(change -> amount(change, change.added().filter(_ -> change.onlyIf() == null))).toList();
            return new Vocation(texts.plain(effects.getFirst().title).orElseThrow(), kind.getKey().equals(WITHOUT_ROOM), each,
                    factions.major().stream().map(faction -> new ForFaction(catalogue.withKey(faction), forFaction(faction, each, effects, traits),
                            ownPeople(faction, effects, people))).filter(one -> !one.each().equals(each) || one.own().isPresent()).toList());
        }).toList();
    }

    /** With what its traits add, and without what is worth nothing to it. */
    private List<Amount> forFaction(String faction, List<Amount> each, List<VocationRow> marks, List<Trait> traits) {
        Map<Yield.Kind, Integer> amounts = new LinkedHashMap<>();
        each.forEach(one -> amounts.merge(one.of(), one.amount(), Integer::sum));
        traits.stream().filter(trait -> factions.withTrait(trait.trait).contains(faction))
                .flatMap(trait -> numbers.changes(trait.effect).stream()).map(change -> change.on(VOCATIONS_OF_ALL_CITIES))
                .filter(change -> isFor(change, marks)).map(change -> amount(change, change.added()))
                .forEach(one -> amounts.merge(one.of(), one.amount(), Integer::sum));
        factions.noUseFor(faction).forEach(amounts::remove);
        return amounts.entrySet().stream().map(one -> new Amount(one.getKey(), one.getValue())).toList();
    }

    private Optional<OwnPeople> ownPeople(String faction, List<VocationRow> marks, List<Work> people) {
        return people.stream().filter(one -> one.faction.equals(faction)).flatMap(one -> numbers.changes(one.effect).stream()
                .filter(change -> change.property().equals("ApprovalProduced") && WHERE_THEY_WORK.equals(change.receivers()))
                .filter(change -> isFor(change, marks))
                .map(change -> new OwnPeople(catalogue.page(one.people),
                        whole(change.on(WHERE_THEY_WORK).added().orElseThrow(() -> unknown(change)))))).findFirst();
    }

    /** @param marks what the game knows a Vocation by */
    private static boolean isFor(Change change, List<VocationRow> marks) {
        return change.onlyIf() == null || marks.stream().anyMatch(mark -> mark.effect.endsWith("/" + change.onlyIf() + ".json"));
    }

    private List<Ref> noneByWater() {
        Set<String> with = export.sql(BY_WATER).query(Trait.class).stream().filter(trait -> numbers.changes(trait.effect).stream()
                        .filter(change -> TILES.equals(change.receivers()) && NEAR_WATER.equals(change.onlyIf())).filter(ApprovalReader::takesAll)
                        .map(Change::property).collect(toSet()).containsAll(ALL_YIELDS))
                .flatMap(trait -> factions.withTrait(trait.trait).stream()).collect(toSet());
        List<Ref> dry = factions.major().stream().filter(with::contains).map(catalogue::withKey).toList();
        export.bad().reportIfNone("faction that gets nothing beside water", dry.stream());
        return dry;
    }

    private static boolean takesAll(Change change) {
        return change.on(TILES).share().filter(share -> share.compareTo(BigDecimal.ONE.negate()) == 0).isPresent();
    }

    private static Amount amount(Change change, Optional<BigDecimal> added) {
        return new Amount(Optional.ofNullable(OF_A_PERSON.get(change.property())).orElseThrow(() -> unknown(change)),
                whole(added.orElseThrow(() -> unknown(change))));
    }

    private static BigDecimal always(Change change, Function<Change, Optional<BigDecimal>> amount) {
        return amount.apply(change).filter(_ -> change.onlyIf() == null).orElseThrow(() -> unknown(change));
    }

    private static IllegalStateException unknown(Change change) {
        return new IllegalStateException("has a rule that the site cannot read: " + change);
    }

    private CityCap cityCap(List<Deed> deeds, List<MajorFaction> majorFactions) {
        Optional<List<BigDecimal>> rule = numbers.ofRule(EMPIRE, "ApprovalMalusFromOverExpension", Operation.ADDS, TOO_MANY_CITIES);
        Optional<List<BigDecimal>> tooMany = rule
                .filter(all -> all.get(0).equals(all.get(1)) && all.get(3).intValue() == 1 && all.get(4).signum() == 0);
        if (rule.isPresent() && tooMany.isEmpty()) {
            export.bad().report("Too many Cities cost Approval in another way than the site knows: " + rule.get());
        }
        List<CapChange> changes = export.sql(CITY_CAP).query(Giver.class).stream().filter(giver -> !giver.effect.equals(EMPIRE))
                .flatMap(giver -> export.bad()
                        .leaveOutIfBad(giver.path, "change of the City Cap", () -> capChange(giver, deeds, majorFactions)).stream())
                .flatMap(Optional::stream).toList();
        export.bad().reportIfNone("change of the City Cap", changes.stream());
        return new CityCap(whole(numbers.added(EMPIRE, CAP)), whole(tooMany.map(all -> all.get(0))), whole(tooMany.map(all -> all.get(2))), changes);
    }

    /** @return empty for a trait that only a faction made by a player can have */
    private Optional<CapChange> capChange(Giver giver, List<Deed> deeds, List<MajorFaction> majorFactions) {
        Optional<Ref> page = catalogue.at(giver.path);
        Optional<Deed> deed = page.flatMap(ref -> deeds.stream().filter(one -> one.ref().equals(ref)).findFirst());
        List<String> onlyFor = factions.withTrait(giver.affinity != null ? giver.affinity : giver.path);
        boolean isForEverybody = giver.era != null || deed.isPresent();
        if (!isForEverybody && onlyFor.isEmpty()) {
            if (page.filter(ref -> ref.kind() == Kind.TRAIT).isPresent()) {
                return Optional.empty();
            }
            throw new IllegalStateException("does not say who gets it");
        }
        List<Change> changes = numbers.changes(giver.effect);
        Change change = changes.stream().filter(one -> one.property().equals(CAP)).findFirst().orElseThrow();
        Optional<Integer> territories = changes.stream()
                .filter(one -> one.property().equals(OF_EACH_CITY) && CITIES.equals(one.receivers())).findFirst()
                .map(one -> whole(always(one.on(CITIES), Change::added)));
        Optional<Integer> most = change.atMost().map(ApprovalReader::whole);
        int amount = whole(always(change, one -> one.atMost().or(one::added)));
        Optional<Integer> adds = Optional.of(amount).filter(_ -> most.isEmpty() && amount < WITHOUT_END);
        return Optional.of(new CapChange(adds, most, Optional.ofNullable(giver.era), deed, texts.plain(giver.gauge)
                .map(gauge -> gaugeStep(gauge, giver.at, majorFactions)), territories, onlyFor.stream().sorted().map(catalogue::withKey).toList()));
    }

    private static GaugeStep gaugeStep(String name, @Nullable Integer at, List<MajorFaction> majorFactions) {
        if (at == null) {
            throw new IllegalStateException("does not say which step of the gauge it is");
        }
        return new GaugeStep(name, at, majorFactions.stream().flatMap(faction -> faction.gauges().stream()).filter(gauge -> gauge.name().equals(name))
                .flatMap(gauge -> Stream.ofNullable(gauge.unit())).findFirst());
    }

    /** What an event gives for a time stands with the events. Nothing gives the other steps of it. */
    private List<Loss> losses(Things things, List<Outcome> forATime) {
        Set<String> fromEvents = forATime.stream().flatMap(outcome -> outcome.things().stream()).map(Ref::key).distinct()
                .flatMap(key -> Stream.concat(Stream.of(key), export.sql(OTHER_STEPS).param("key", key).query(String.class).stream()))
                .collect(toSet());
        return things.byKey().values().stream()
                .filter(thing -> thing.listed() && TAKE_SOME.contains(thing.ref().kind()) && !fromEvents.contains(thing.ref().key()))
                .map(thing -> new Loss(thing.ref(), thing.effects().stream().filter(ApprovalReader::takesSome).toList()))
                .filter(loss -> !loss.lines().isEmpty() || loss.by().key().equals(CORRUPTION))
                .sorted(comparing((Loss loss) -> loss.by().kind()).thenComparing(this::greatest).thenComparing(Loss::by, Ref.BY_NAME)).toList();
    }

    private int greatest(Loss loss) {
        return amounts(loss.lines()).min().orElse(0);
    }

    private static boolean takesSome(EffectLine line) {
        return line.change().filter(change -> change.how() == How.TAKES && change.of().contains(Yield.Kind.APPROVAL)).isPresent();
    }

    private List<ForATime> fromEvents(List<Outcome> forATime) {
        Map<Integer, Set<Integer>> amounts = forATime.stream().collect(groupingBy(outcome -> outcome.turns().orElseThrow(), TreeMap::new,
                flatMapping(status -> amounts(status.does()).boxed(), toCollection(() -> new TreeSet<Integer>(Comparator.reverseOrder())))));
        return amounts.entrySet().stream().filter(time -> !time.getValue().isEmpty())
                .map(time -> new ForATime(time.getKey(), List.copyOf(time.getValue()))).toList();
    }

    /** What the lines take. */
    private IntStream amounts(List<EffectLine> lines) {
        return lines.stream().filter(ApprovalReader::takesSome).flatMap(line -> yields.changesIn(line, List.of()).stream())
                .filter(change -> change.of() == Yield.Kind.APPROVAL).flatMap(change -> change.amount().stream()).mapToInt(Integer::intValue);
    }

    private @Nullable Overthrow overthrow() {
        Optional<OverthrowRow> rule = export.sql(OVERTHROW).query(OverthrowRow.class).stream().findFirst();
        export.bad().reportIfNone("Overthrow at Normal speed", rule.stream());
        return rule.flatMap(row -> export.bad().leaveOutIfBad(row.path, "Overthrow", () -> overthrow(row))).orElse(null);
    }

    private Overthrow overthrow(OverthrowRow row) {
        Change gift = numbers.changes(row.afterwards).stream().filter(change -> change.property().equals("ApprovalGain")).findFirst().orElseThrow();
        return new Overthrow(row.starts, row.lasts, shares(numbers.changes(row.during).stream()
                .filter(change -> CITIES.equals(change.receivers())).map(change -> change.on(CITIES))),
                whole(always(gift.on(CITIES), Change::added)), row.givesFor);
    }

    private static Stream<OfFaction> fromTraits(MajorFaction faction) {
        return faction.traits().stream().map(trait -> new OfFaction(faction.ref(), trait.ref(), raising(trait.effects())))
                .filter(one -> !one.lines().isEmpty());
    }

    private static List<EffectLine> raising(List<EffectLine> lines) {
        List<EffectLine> raising = new ArrayList<>();
        Optional<EffectLine> heading = Optional.empty();
        for (EffectLine line : lines) {
            if (!line.under()) {
                heading = Optional.of(line);
            }
            if (line.change().filter(change -> change.how() == How.GIVES && change.of().contains(Yield.Kind.APPROVAL)).isPresent()) {
                heading.filter(one -> line.under() && !raising.contains(one)).ifPresent(raising::add);
                raising.add(line);
            }
        }
        return raising;
    }

    private static @Nullable Integer whole(Optional<BigDecimal> number) {
        return number.map(ApprovalReader::whole).orElse(null);
    }

    private static int whole(BigDecimal number) {
        return number.intValueExact();
    }
}
