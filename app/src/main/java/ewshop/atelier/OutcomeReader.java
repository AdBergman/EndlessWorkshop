package ewshop.atelier;

import static java.util.function.Predicate.not;
import static java.util.stream.Collectors.joining;
import static java.util.stream.Collectors.toMap;
import static java.util.stream.Collectors.toSet;

import ewshop.atelier.Conditions.Condition;
import ewshop.core.EffectLine;
import ewshop.core.EffectLine.How;
import ewshop.core.Kind;
import ewshop.core.Piece;
import ewshop.core.Ref;
import ewshop.core.Thing;
import ewshop.core.Things;
import ewshop.core.Yield;
import ewshop.core.faction.MajorFaction.Trait;
import ewshop.core.quest.Amount;
import ewshop.core.quest.Amount.Table;
import ewshop.core.quest.Outcome;
import ewshop.core.quest.Outcome.OnlyIf;
import ewshop.core.quest.Outcome.Sort;
import ewshop.core.quest.Outcomes;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;
import java.util.regex.Pattern;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** Reads what the answers of quests and events bring. A wrong sign here costs a player his game, so nothing is guessed from a number alone. */
final class OutcomeReader {
    private static final String EVENT_EFFECT = "SimulationEventEffect";

    /** By the export's name for the effect, without the beginning that all have. */
    private static final Map<String, Sort> SORTS = Map.ofEntries(
            Map.entry("_AddOrRemoveMoney", Sort.AMOUNT),
            Map.entry("_AddOrRemoveInfluence", Sort.AMOUNT),
            Map.entry("_AddResearch", Sort.AMOUNT),
            Map.entry("_AddFoodStock", Sort.AMOUNT),
            Map.entry("_AddOrRemoveResource", Sort.AMOUNT),
            Map.entry("_AddOrRemovePopulation", Sort.POPULATION),
            Map.entry("_AddOrRemovePopulationFromEmpire", Sort.POPULATION),
            Map.entry("_AddOrRemoveMinorEmpirePopulation", Sort.POPULATION),
            Map.entry("_ApplyStatus", Sort.STATUS),
            Map.entry("_ApplyStatusOnArmyUnits", Sort.STATUS),
            Map.entry("_ApplyStatusOnEmpireSettlements", Sort.STATUS),
            Map.entry("_ApplyStatusOnEmpireArmiesUnits", Sort.STATUS),
            Map.entry("_RemoveStatus", Sort.STATUS_ENDS),
            Map.entry("_AddEmpirePermanentFactionTrait", Sort.TRAIT),
            Map.entry("_ApplyDescriptor", Sort.EMPIRE_EFFECT),
            Map.entry("_ApplyCostModifier", Sort.PRICE_CHANGE),
            Map.entry("_LootEquipment", Sort.EQUIPMENT),
            Map.entry("_AddRandomEquipment", Sort.EQUIPMENT),
            Map.entry("_UnlockTechnology", Sort.TECHNOLOGY),
            Map.entry("_UnlockConstructible", Sort.UNLOCK),
            Map.entry("_UnlockEmpireAction", Sort.UNLOCK),
            Map.entry("_ChangeEmpireFactionState", Sort.STANCE),
            Map.entry("_SwitchFactionLeader", Sort.LEADER),
            Map.entry("_PacifyMinorFaction", Sort.PACIFICATION),
            Map.entry("NarrativeSpawner_SpawnArmy", Sort.ARMY),
            Map.entry("Narrative_AddMinorUnitInArmy", Sort.UNIT_JOINS),
            Map.entry("_KillUnitFromArmy", Sort.UNIT_DIES),
            Map.entry("_AddEmpireUnitAbility", Sort.UNIT_ABILITY),
            Map.entry("_RemoveEmpireUnitAbility", Sort.UNIT_ABILITY_ENDS),
            Map.entry("_UnlockHero", Sort.HERO_JOINS),
            Map.entry("_TransferWorldHeroToMajorEmpire", Sort.HERO_JOINS),
            Map.entry("Narrative_AddHeroPointToHero", Sort.HERO_LEVEL),
            Map.entry("Narrative_AddHeroPointToAllHeroes", Sort.HERO_LEVEL),
            Map.entry("_AddHeroTrait", Sort.HERO_TRAIT),
            Map.entry("_ApplyLoneWolfOnHero", Sort.HERO_TRAIT),
            Map.entry("Narrative_AddExperienceToEntity", Sort.EXPERIENCE),
            Map.entry("_HealEntity", Sort.HEALTH),
            Map.entry("_HurtEntity", Sort.HEALTH),
            Map.entry("_GiveCourtesan", Sort.NOTABLE_JOINS),
            Map.entry("_DestroyCourtesanPermanently", Sort.NOTABLE_LOST),
            Map.entry("_RevokeCouncilor", Sort.COUNCILOR_LOST),
            Map.entry("_SpawnSettlement", Sort.SETTLEMENT),
            Map.entry("_GiveVision", Sort.VISION),
            Map.entry("Narrative_RevealTerritory", Sort.VISION),
            Map.entry("_SterilizeTile", Sort.TILE_STERILE));

    /** What only sets up the scene for a quest or for the game's own computer players, and changes nothing that a player has. */
    private static final Set<String> SETS_THE_SCENE = Set.of("_TriggerQuest", "_TriggerMoodMessage", "_AskToSelectVictoryPath",
            "_TriggerTutorialScenarioEnd", "NarrativeSpawner_SpawnCollectible", "NarrativeSpawner_SpawnQuestPOI", "_SpawnSandRuin");
    /** The same where the game hides it: what a map shows, and how strong the armies are that a task asks to beat. */
    private static final Set<Sort> SETS_THE_SCENE_WHEN_HIDDEN = Set.of(Sort.VISION, Sort.EXPERIENCE, Sort.HEALTH);

    /** Whom an effect reaches by its name alone, where the file says no more. "Then": what is founded or built later goes without. */
    private static final Map<String, String> REACHED = Map.of(
            "_ApplyStatusOnEmpireSettlements", "all your Cities and Camps",
            "_ApplyStatusOnEmpireArmiesUnits", "all your armies",
            "_ApplyStatusOnArmyUnits", "an army, which one: Not known",
            "_RemoveStatus", "a unit, which one: Not known");

    /** By the export's word for the effect. A resource is a record of its own. */
    private static final Map<String, String> CURRENCIES = Map.of("_AddOrRemoveMoney", "GameDust", "_AddOrRemoveInfluence", "GameInfluence",
            "_AddResearch", "GameScience", "_AddFoodStock", "GameFood");
    private static final Map<String, Yield.Kind> YIELDS = Map.of("_AddOrRemoveMoney", Yield.Kind.DUST, "_AddOrRemoveInfluence",
            Yield.Kind.INFLUENCE, "_AddResearch", Yield.Kind.SCIENCE, "_AddFoodStock", Yield.Kind.FOOD);
    private static final Map<String, Boolean> POLARITIES = Map.of("Bonus", true, "Malus", false);
    private static final Map<String, Boolean> OWNERS = Map.of("player", true, "enemy", false);
    private static final String WHOM_HE_PLAYS = "affinity";
    /** An event without a window: the game answers it by itself, so what it brings belongs to the answer that sets it off. */
    private static final String SETS_OFF = "_TriggerNarrativeEventConsequence";
    /** Which units get an ability. The record is a class of units. */
    private static final String FOR_UNITS = "UnitClassFilter";

    private static final Set<Sort> GAINS = Set.of(Sort.EQUIPMENT, Sort.TECHNOLOGY, Sort.UNLOCK, Sort.COUNCIL_SEAT, Sort.PACIFICATION, Sort.ARMY,
            Sort.UNIT_JOINS, Sort.HERO_JOINS, Sort.HERO_LEVEL, Sort.NOTABLE_JOINS, Sort.VISION);
    private static final Set<Sort> LOSSES = Set.of(Sort.ENEMY_ARMY, Sort.UNIT_DIES, Sort.NOTABLE_LOST, Sort.COUNCILOR_LOST, Sort.TILE_STERILE);
    /** What the game explains in a sentence where it has no lines for it. */
    private static final Set<Sort> EXPLAINED = Set.of(Sort.TRAIT, Sort.EQUIPMENT, Sort.TECHNOLOGY, Sort.UNLOCK);
    /** One army is what a player expects, so only another number is said. */
    private static final Set<Sort> ARMIES = Set.of(Sort.ARMY, Sort.ENEMY_ARMY, Sort.OTHER_ARMY);
    /** Their amount says it. */
    private static final Set<Sort> COUNTED = Set.of(Sort.AMOUNT, Sort.POPULATION, Sort.EXPERIENCE, Sort.HEALTH);
    private static final Pattern MORE = Pattern.compile("\\+\\d|\\b(Gains|Adds)\\b");
    private static final Pattern LESS = Pattern.compile("-\\d|\\b(Loses|Minimizes|cannot)\\b");
    /** Of these less is better. */
    private static final Pattern BURDEN = Pattern.compile("(?i)\\b(cost|upkeep|consumption|penalty|odds)\\b");
    private static final int LINES = 3;
    private static final String IS = "is ";
    private static final String AN_EMPIRE = "the empire the quest picks";
    /** Their lines say everything that they do. */
    private static final Set<Sort> ONLY_LINES = Set.of(Sort.STATUS, Sort.STATUS_ENDS, Sort.EMPIRE_EFFECT);

    /** The seat that a mark on the empire opens, and what a Notable does in the Council. */
    private static final String BEHIND = """
            SELECT to_path AS path, from_path AS target FROM edges
            WHERE from_category = 'CouncilSeatDefinition' AND to_category = 'EmpireBonusDescriptor' AND proof = 'proven'
            UNION ALL
            SELECT from_path, to_path FROM edges
            WHERE json_pointer LIKE '/CouncilorEffect/%' AND proof = 'proven' AND to_path IS NOT NULL
            """;

    /**
     * An effect, and the paths and keys of the records that it names.
     *
     * @param atStart it comes when a task begins
     */
    record Found(String path, Effect effect, List<String> records, List<String> keys, @Nullable String amount, @Nullable String level,
                 boolean atStart) {

        /**
         * @param path  of the quest or event
         * @param place of the list in its value, such as {@code $.answers[0].effects}
         */
        static List<Found> in(String path, List<Effect> effects, String place, Map<String, String> links) {
            return IntStream.range(0, effects.size()).mapToObj(index -> {
                Effect effect = effects.get(index);
                String at = place + "[" + index + "]";
                List<String> records = IntStream.range(0, effect.records().size())
                        .mapToObj(record -> links.get(at + ".records[" + record + "].key")).toList();
                return new Found(path, effect, records, effect.records().stream().map(Effect.Named::key).toList(), links.get(at + ".amount.formula"),
                        links.get(at + ".level.formula"), "start".equals(effect.when()));
            }).toList();
        }
    }

    /**
     * What the effects of one answer have to do with each other.
     *
     * @param given the keys of all that they bring
     * @param ended the keys of what they take away again
     * @param picks what the game looks for before
     */
    private record Together(Set<String> given, Set<String> ended, List<Condition> picks) {}

    /**
     * The quests and events that send an army against somebody, such as the army of the player that took the Curiosity. The export calls every
     * army an enemy that is not the player's, also one that only appears in a village. A quest keeps its effects in a record of its own.
     */
    private static final String ATTACKERS = """
            WITH sends AS (
                SELECT path FROM derived_fields
                WHERE field IN ('narrativeEvent', 'questFlow') AND instr(value, 'NarrativeSpawner_SpawnArmy')),
            holds AS (
                SELECT path, path AS record FROM sends
                UNION
                SELECT sends.path, link.to_path FROM sends JOIN edges link ON link.from_path = sends.path AND link.proof = 'proven')
            SELECT DISTINCT holds.path FROM holds JOIN records record ON record.path = holds.record,
                json_each(record.json, '$.serializationData.SerializationNodes') node
            WHERE instr(record.json, 'NarrativeSpawner_SpawnArmy') AND node.value ->> '$.Name' = 'AITarget' AND node.value ->> '$.Data' <> ''
            """;

    private record Behind(String path, String target) {}

    private record Polarity(String polarity) {}

    private record Duration(@Nullable Integer turns, String mode) {}

    private record Change(String operation, BigDecimal value) {}

    private record VictoryPath(List<String> keyBeatTraits) {}

    private final Catalogue catalogue;
    private final NamesWithoutPage names;
    private final EffectReader effects;
    private final TraitReader traits;
    private final Things things;
    private final BadRecords bad;
    private final Factions factions;
    private final Map<String, EventFlow> events;
    private final Map<String, Map<String, String>> eventLinks;
    private final Map<String, String> behind;
    private final Map<String, Polarity> polarities;
    private final Map<String, Duration> durations;
    private final Map<String, Change> changes;
    private final RuleTables rules;
    /** The way to win for each trait that belongs to one. */
    private final Map<String, Ref> victoryPaths;
    private final Set<String> attackers;
    /** The class of Heroes that alone can wear an item. */
    private final Map<String, String> onlyClasses;

    OutcomeReader(Export export, Catalogue catalogue, NamesWithoutPage names, EffectReader effects, TraitReader traits, Factions factions,
                  Map<String, EventFlow> events, Things things, Map<String, String> onlyClasses) {
        this.catalogue = catalogue;
        this.names = names;
        this.effects = effects;
        this.traits = traits;
        this.things = things;
        this.factions = factions;
        this.events = events;
        this.onlyClasses = onlyClasses;
        eventLinks = export.links("narrativeEvent");
        bad = export.bad();
        behind = export.sql(BEHIND).query(Behind.class).stream().collect(toMap(Behind::path, Behind::target, (first, _) -> first));
        polarities = export.field("statusPolarity", Polarity.class);
        durations = export.field("statusDuration", Duration.class);
        changes = export.field("costModifier", Change.class);
        rules = new RuleTables(export);
        victoryPaths = victoryPaths(export);
        attackers = Set.copyOf(export.sql(ATTACKERS).query(String.class).list());
        bad.reportIfNone("army that an event sends against somebody", attackers.stream());
    }

    private Map<String, Ref> victoryPaths(Export export) {
        Map<String, Map<String, String>> links = export.links("victoryPath");
        return export.field("victoryPath", VictoryPath.class).entrySet().stream().flatMap(path -> catalogue.at(path.getKey()).stream()
                .flatMap(ref -> IntStream.range(0, path.getValue().keyBeatTraits.size())
                        .mapToObj(index -> links.get(path.getKey()).get("$.keyBeatTraits[" + index + "]"))
                        .filter(Objects::nonNull).map(trait -> Map.entry(trait, ref))))
                .collect(toMap(Map.Entry::getKey, Map.Entry::getValue, (first, _) -> first));
    }

    /**
     * @param found of one answer, or of one task of an answer
     * @param picks what the game looks for before
     */
    Outcomes read(List<Found> found, List<Condition> picks) {
        List<Found> all = found.stream().flatMap(this::withWhatItSetsOff).toList();
        var together = new Together(
                all.stream().flatMap(one -> Stream.concat(one.keys.stream(), one.records.stream().flatMap(this::openedByTechnology)))
                        .collect(toSet()),
                all.stream().filter(one -> SORTS.get(wordOf(one)) == Sort.STATUS_ENDS).flatMap(one -> one.keys.stream()).collect(toSet()), picks);
        var shown = new ArrayList<Outcome>();
        var notShown = new ArrayList<Outcome>();
        var unsaid = new ArrayList<Outcome>();
        for (Found one : all) {
            boolean told = one.effect.shown() || Boolean.TRUE.equals(one.effect.notice());
            outcome(one, together).ifPresent(outcome ->
                    (told ? shown : decidesSomething(outcome) && !isStaging(one, outcome, together) ? notShown : unsaid).add(outcome));
        }
        return new Outcomes(withoutTheOtherCase(shown), withoutTheOtherCase(notShown), withoutTheOtherCase(unsaid));
    }

    /** The file says it once for a faction and once for all others. Where both get the same, everybody does. */
    private static List<Outcome> withoutTheOtherCase(List<Outcome> all) {
        return all.stream().filter(outcome -> all.subList(0, all.indexOf(outcome)).stream().noneMatch(outcome::isTheSameOtherwise))
                .map(outcome -> all.stream().anyMatch(outcome::isTheSameOtherwise) ? outcome.always() : outcome).toList();
    }

    /** A status without a name that ends with the task belongs to how the game stages it. */
    private static boolean isStaging(Found found, Outcome outcome, Together together) {
        return (outcome.sort() == Sort.STATUS || outcome.sort() == Sort.STATUS_ENDS) && outcome.things().isEmpty() && outcome.names().isEmpty()
                && together.ended.containsAll(found.keys);
    }

    private Stream<String> openedByTechnology(@Nullable String path) {
        return catalogue.at(path).filter(ref -> ref.kind() == Kind.TECHNOLOGY).stream()
                .flatMap(_ -> effects.given(path).stream()).flatMap(gift -> catalogue.at(gift.target()).stream()).map(Ref::key);
    }

    private Stream<Found> withWhatItSetsOff(Found found) {
        EventFlow event = found.effect.effect().equals(EVENT_EFFECT + SETS_OFF) ? events.get(found.records.getFirst()) : null;
        if (event == null || event.opening() != null) {
            return Stream.of(found);
        }
        Map<String, String> links = eventLinks.getOrDefault(found.records.getFirst(), Map.of());
        return IntStream.range(0, event.answers().size()).boxed().flatMap(index -> {
            EventFlow.Choice answer = event.answers().get(index);
            String place = "$.answers[" + index + "]";
            List<Condition> conditions = Stream.of(event.trigger().onlyIf(), event.trigger().picks(), answer.onlyIf())
                    .flatMap(some -> Conditions.of(some).stream()).filter(condition -> !condition.isAMark()).toList();
            List<Condition> clear = conditions.stream().filter(not(Condition::isBetweenTwoPicks)).toList();
            var onlyIf = conditions.isEmpty() ? null : new Effect.OnlyIf(Conditions.words(clear).orElse(null),
                    clear.size() == 1 ? whomHePlays(answer.onlyIf(), place, links) : List.of());
            List<Effect> effects = answer.effects().stream().map(effect -> effect.hiddenAnd(onlyIf)).toList();
            return Found.in(found.records.getFirst(), effects, place + ".effects", links).stream();
        });
    }

    private List<Effect.NeededTrait> whomHePlays(@Nullable Conditions conditions, String place, Map<String, String> links) {
        List<Condition> all = conditions == null ? List.of() : conditions.conditions();
        return IntStream.range(0, all.size()).filter(index -> all.get(index).type().equals(WHOM_HE_PLAYS)).mapToObj(index -> {
            String affinity = links.get(place + ".onlyIf.conditions[" + index + "].records[0]");
            return new Effect.NeededTrait(all.get(index).records().getFirst(), !all.get(index).absent(), factions.withTrait(affinity));
        }).toList();
    }

    /** A mark that nothing asks for is only a note of the game to itself. */
    private static boolean decidesSomething(Outcome outcome) {
        return switch (outcome.sort()) {
            case TRAIT, STATUS, STATUS_ENDS, EMPIRE_EFFECT -> !outcome.does().isEmpty() || !outcome.opens().isEmpty();
            default -> !SETS_THE_SCENE_WHEN_HIDDEN.contains(outcome.sort());
        };
    }

    private static String wordOf(Found found) {
        return found.effect.effect().replaceFirst("^" + EVENT_EFFECT, "");
    }

    private Optional<Outcome> outcome(Found found, Together together) {
        String word = wordOf(found);
        if (found.effect.reachesNothing() || found.effect.isOnlyForThoseWhoHaveIt() || SETS_THE_SCENE.contains(word)) {
            return Optional.empty();
        }
        if (!SORTS.containsKey(word)) {
            bad.report("The site has no words for what an answer brings: " + found.effect.effect());
            return Optional.empty();
        }
        Sort sort = sortOf(SORTS.get(word), found);
        Effect effect = found.effect;
        List<EffectLine> does = sort == Sort.NOTABLE_LOST ? whatGoesWith(effect.on(), together.picks) : does(sort, found.records);
        List<Ref> things = CURRENCIES.containsKey(word) ? List.of(catalogue.withKey(CURRENCIES.get(word))) : thingsOf(found);
        boolean hasAPage = !things.isEmpty() && things.stream().noneMatch(thing -> thing.kind() == Kind.NOTABLE);
        List<List<EffectLine>> printed = EffectLine.asPrinted(does);
        List<List<EffectLine>> first = hasAPage ? firstOf(printed) : printed;
        List<Ref> opens = sort == Sort.TRAIT ? opens(found.records.getFirst(), together.given) : List.of();
        Optional<Amount> amount = amount(sort, found);
        return Optional.of(Outcome.builder()
                .sort(sort)
                .things(things)
                .names(namesOf(sort, found))
                .oneOf(Boolean.TRUE.equals(effect.oneOf()))
                .amount(amount.filter(many -> !ARMIES.contains(sort) || !many.value().equals(Optional.of(BigDecimal.ONE))))
                .level(Optional.ofNullable(effect.level()).map(level -> amount(level, found.level)))
                .more(Optional.ofNullable(effect.openUnits()).orElse(0))
                .noUseFor(Optional.of(noUseFor(sort, found, does)).filter(some -> !some.isEmpty()))
                .wornOnlyBy(Optional.of(wornOnlyBy(things)).filter(some -> !some.isEmpty()))
                .where(Optional.ofNullable(effect.on()).map(target -> reached(target, together.picks)).or(() -> unitsOf(found))
                        .or(() -> Optional.ofNullable(REACHED.get(word))))
                .turns(turns(sort, found))
                .forGood(isForGood(sort, found) && !together.ended.containsAll(found.keys))
                .gain(gain(sort, found, amount, does))
                .mixed(does.stream().anyMatch(OutcomeReader::isGain) && does.stream().anyMatch(OutcomeReader::isLoss))
                .does(first.stream().flatMap(List::stream).toList())
                .moreLines(printed.size() - first.size())
                .text(does.isEmpty() && EXPLAINED.contains(sort) ? textOf(things).or(() -> textOf(opens)) : Optional.empty())
                .opens(opens)
                .counts(found.records.stream().flatMap(path -> Stream.ofNullable(victoryPaths.get(path))).findFirst())
                .onlyIf(Optional.ofNullable(effect.onlyIf()).map(condition -> onlyIf(condition, together.given)))
                .atStart(found.atStart)
                .build());
    }

    private Sort sortOf(Sort sort, Found found) {
        return switch (sort) {
            case ARMY -> Json.word(OWNERS, String.valueOf(found.effect.armyOf())) ? Sort.ARMY
                    : attackers.contains(found.path) ? Sort.ENEMY_ARMY : Sort.OTHER_ARMY;
            case EMPIRE_EFFECT -> behind.containsKey(found.records.getFirst()) ? Sort.COUNCIL_SEAT : Sort.EMPIRE_EFFECT;
            default -> sort;
        };
    }

    /** A record without a page is not left out silently: the outcome then has a name or lines, or nothing at all, and the page says that. */
    private List<Ref> thingsOf(Found found) {
        List<Effect.Named> records = found.effect.records();
        return IntStream.range(0, records.size()).filter(index -> !records.get(index).field().equals(FOR_UNITS))
                .mapToObj(found.records::get).flatMap(path -> catalogue.at(path).stream()).toList();
    }

    /** "the Hero the quest picks", and "the Hero the quest picks is Pryzja" is a condition. Of an empire it is only known what it has. */
    private static String reached(Effect.Target target, List<Condition> picks) {
        List<String> known = picks.stream().filter(condition -> !condition.absent() && !condition.records().isEmpty()).map(Condition::plain)
                .filter(plain -> plain.startsWith(target.plain() + " ")).map(plain -> plain.substring(target.plain().length() + 1)).toList();
        return known.stream().filter(plain -> plain.startsWith(IS)).map(plain -> plain.substring(IS.length())).findFirst()
                .or(() -> known.stream().filter(_ -> target.plain().equals(AN_EMPIRE)).map("the empire that "::concat).findFirst())
                .orElse(target.plain());
    }

    private List<Ref> noUseFor(Sort sort, Found found, List<EffectLine> does) {
        List<String> keys = switch (sort) {
            case AMOUNT -> Optional.ofNullable(YIELDS.get(wordOf(found))).map(yield -> whoDoesNotUse(Set.of(yield))).orElse(List.of());
            case TECHNOLOGY -> found.records.stream().flatMap(path -> factions.closedTo(path).stream()).toList();
            default -> ONLY_LINES.contains(sort) ? whoDoesNotUse(yieldsOf(does)) : List.of();
        };
        return keys.stream().map(catalogue::withKey).toList();
    }

    private Map<String, String> wornOnlyBy(List<Ref> items) {
        return items.stream().map(Ref::key).filter(onlyClasses::containsKey)
                .collect(toMap(key -> key, onlyClasses::get, (first, _) -> first, TreeMap::new));
    }

    /** What all lines are about. Empty as soon as one is about something else. */
    private static Set<Yield.Kind> yieldsOf(List<EffectLine> lines) {
        List<Optional<EffectLine.Change>> all = changes(lines).toList();
        return all.stream().allMatch(Optional::isPresent) ? all.stream().flatMap(change -> change.get().of().stream()).collect(toSet()) : Set.of();
    }

    private static Stream<Optional<EffectLine.Change>> changes(List<EffectLine> lines) {
        return lines.stream().filter(not(EffectLine::endsWithColon)).map(EffectLine::change);
    }

    private List<String> whoDoesNotUse(Set<Yield.Kind> yields) {
        return yields.isEmpty() ? List.of()
                : factions.major().stream().filter(faction -> factions.noUseFor(faction).containsAll(yields)).toList();
    }

    private Optional<String> unitsOf(Found found) {
        List<Effect.Named> records = found.effect.records();
        return IntStream.range(0, records.size()).filter(index -> records.get(index).field().equals(FOR_UNITS))
                .mapToObj(found.records::get).flatMap(path -> catalogue.at(path).stream()).map(Ref::name).findFirst();
    }

    private List<String> namesOf(Sort sort, Found found) {
        return switch (sort) {
            case STANCE, LEADER -> List.of(names.name(found.records.getFirst()));
            case COUNCIL_SEAT -> List.of(names.name(behind.get(found.records.getFirst())));
            default -> found.records.stream().filter(path -> catalogue.at(path).isEmpty()).flatMap(path -> names.find(path).stream()).toList();
        };
    }

    /** What the empire can build or do because it has the trait. A higher level of a District needs no word of its own. */
    private List<Ref> opens(String trait, Set<String> given) {
        return traits.opens(trait).stream().filter(ref -> !given.contains(ref.key()))
                .filter(ref -> things.find(ref.key()).flatMap(Thing::levelOf).isEmpty()).toList();
    }

    private Optional<List<Piece>> textOf(List<Ref> some) {
        return some.size() == 1 ? things.find(some.getFirst().key()).flatMap(Thing::text) : Optional.empty();
    }

    private List<EffectLine> does(Sort sort, List<String> records) {
        if (records.size() != 1 && sort != Sort.UNIT_ABILITY) {
            return List.of();
        }
        String path = records.getFirst();
        return switch (sort) {
            case STATUS, STATUS_ENDS -> thingAt(path).map(Thing::effects).orElseGet(() -> effects.of(path, Kind.STATUS));
            case TRAIT -> thingAt(path).map(_ -> traits.read(path, things)).map(Trait::effects).orElseGet(() -> effects.appliedByTrait(path));
            case EMPIRE_EFFECT -> effects.shownBy(path);
            case PRICE_CHANGE -> effects.linesOf(List.of(path));
            case NOTABLE_JOINS -> linesAt(behind.get(path));
            case AMOUNT, POPULATION, ARMY, ENEMY_ARMY, OTHER_ARMY, UNIT_JOINS, HERO_JOINS, COUNCIL_SEAT -> List.of();
            default -> linesAt(path);
        };
    }

    /** What a Notable gave in the Council. Who it is, only the quest says that picks him: "the Notable the quest picks is Eudi'emil". */
    private List<EffectLine> whatGoesWith(Effect.@Nullable Target notable, List<Condition> picks) {
        return picks.stream().filter(condition -> notable != null && !condition.absent() && condition.plain().startsWith(notable.plain() + " " + IS))
                .flatMap(condition -> condition.records().stream()).flatMap(key -> catalogue.pathOf(key).stream())
                .flatMap(path -> linesAt(behind.get(path)).stream()).toList();
    }

    private List<EffectLine> linesAt(@Nullable String path) {
        return thingAt(path).map(Thing::effects).orElse(List.of());
    }

    /** The first ones as the site prints them, and every loss among the others: nobody should learn of it only on another page. */
    private static List<List<EffectLine>> firstOf(List<List<EffectLine>> lines) {
        var shown = new TreeSet<Integer>();
        int heading = -1;
        for (int index = 0; index < lines.size(); index++) {
            List<EffectLine> line = lines.get(index);
            if (line.getFirst().endsWithColon()) {
                heading = index;
            } else if (index < LINES || line.stream().anyMatch(OutcomeReader::isLoss)) {
                shown.add(index);
                if (heading >= 0 && line.getFirst().under()) {
                    shown.add(heading);
                }
            }
        }
        return shown.stream().map(lines::get).toList();
    }

    /** What a line does to a yield is known. For everything else, such as Might or Titanium, its words say it. */
    private static boolean isLoss(EffectLine line) {
        return line.change().map(change -> change.how() == How.TAKES).orElseGet(() -> says(isBurden(line) ? MORE : LESS, line));
    }

    private static boolean isGain(EffectLine line) {
        return line.change().map(change -> change.how() != How.TAKES).orElseGet(() -> says(isBurden(line) ? LESS : MORE, line));
    }

    private static boolean isBurden(EffectLine line) {
        return says(BURDEN, line);
    }

    private static boolean says(Pattern pattern, EffectLine line) {
        return pattern.matcher(line.rightWords()).find();
    }

    private Optional<Thing> thingAt(@Nullable String path) {
        return catalogue.at(path).flatMap(ref -> things.find(ref.key()));
    }

    private Optional<Amount> amount(Sort sort, Found found) {
        Effect.Amount amount = found.effect.amount();
        if (sort == Sort.PRICE_CHANGE) {
            return Optional.of(percent(changeOf(found).value.subtract(BigDecimal.ONE)));
        }
        if (amount == null) {
            return Optional.empty();
        }
        Amount read = amount(amount, found.amount);
        return Optional.of(isHurt(found) ? read.less() : read);
    }

    private static boolean isHurt(Found found) {
        return found.effect.effect().equals(EVENT_EFFECT + "_HurtEntity");
    }

    private Change changeOf(Found found) {
        Change change = changes.get(found.records.getFirst());
        if (change == null || !change.operation.equals("multiply")) {
            throw new IllegalStateException("changes a price in a way that the site does not know: " + change);
        }
        return change;
    }

    private static Amount percent(BigDecimal share) {
        return new Amount(Optional.of(plain(share.movePointRight(2))), true, Optional.empty(), Optional.empty());
    }

    /** 50 instead of 50.0 or 5E+1. */
    private static BigDecimal plain(BigDecimal number) {
        return new BigDecimal(number.stripTrailingZeros().toPlainString());
    }

    /** @param formula the path of the rule behind the amount */
    Amount amount(Effect.Amount amount, @Nullable String formula) {
        if (amount.value() != null) {
            return Boolean.TRUE.equals(amount.share()) ? percent(amount.value())
                    : new Amount(Optional.of(plain(amount.value())), false, Optional.empty(), Optional.empty());
        }
        Optional<Table> table = rules.of(formula);
        return new Amount(Optional.empty(), false, table, table.isPresent() ? Optional.empty() : Optional.of(amount.words()));
    }

    private Optional<Integer> turns(Sort sort, Found found) {
        return Optional.ofNullable(found.effect.turns()).or(() -> sort == Sort.STATUS && !Boolean.TRUE.equals(found.effect.permanent())
                ? Optional.ofNullable(durations.get(found.records.getFirst())).map(Duration::turns) : Optional.empty());
    }

    private boolean isForGood(Sort sort, Found found) {
        if (sort != Sort.STATUS) {
            return sort == Sort.TRAIT;
        }
        Duration own = durations.get(found.records.getFirst());
        return found.effect.turns() == null && (Boolean.TRUE.equals(found.effect.permanent()) || own != null && own.mode.equals("permanent"));
    }

    private Optional<Boolean> gain(Sort sort, Found found, Optional<Amount> amount, List<EffectLine> does) {
        if (sort == Sort.NOTABLE_JOINS && takesOnly(does)) {
            return Optional.of(false);
        }
        if (GAINS.contains(sort)) {
            return Optional.of(true);
        }
        if (LOSSES.contains(sort)) {
            return Optional.of(false);
        }
        if (COUNTED.contains(sort)) {
            return amount.map(many -> !many.takesAway());
        }
        return switch (sort) {
            case PRICE_CHANGE -> amount.map(Amount::takesAway);
            case STATUS -> isGood(found.records.getFirst());
            case STATUS_ENDS -> isGood(found.records.getFirst()).map(good -> !good);
            case TRAIT, EMPIRE_EFFECT -> takesOnly(does) ? Optional.of(false) : isGood(does);
            default -> Optional.empty();
        };
    }

    private static boolean takesOnly(List<EffectLine> lines) {
        List<EffectLine> saying = lines.stream().filter(not(EffectLine::endsWithColon)).toList();
        return !saying.isEmpty() && saying.stream().allMatch(OutcomeReader::isLoss);
    }

    /** Only where all lines say the same. */
    private static Optional<Boolean> isGood(List<EffectLine> lines) {
        Set<Optional<Boolean>> found = changes(lines).map(change -> change.map(one -> one.how() != How.TAKES)).collect(toSet());
        return found.size() == 1 ? found.iterator().next() : Optional.empty();
    }

    private Optional<Boolean> isGood(String status) {
        return Optional.ofNullable(polarities.get(status)).map(polarity -> POLARITIES.get(polarity.polarity));
    }

    private OnlyIf onlyIf(Effect.OnlyIf condition, Set<String> given) {
        Optional<Effect.NeededTrait> all = condition.traits().size() == 1 ? Optional.of(condition.traits().getFirst()) : Optional.empty();
        return new OnlyIf(Conditions.words(condition.plain()), all.filter(trait -> !trait.has()).isPresent(),
                all.stream().flatMap(trait -> trait.factions().stream()).map(catalogue::withKey).toList(),
                all.filter(trait -> given.contains(trait.trait())).map(Effect.NeededTrait::has));
    }
}
