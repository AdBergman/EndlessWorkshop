package ewshop.gamefile;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toList;

import ewshop.domain.Heroes;
import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.domain.faction.MinorFaction.Price;
import ewshop.domain.faction.MinorFaction.Way;
import ewshop.domain.faction.WinningOver;
import ewshop.domain.faction.WinningOver.Change;
import ewshop.domain.faction.WinningOver.Slots;
import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.jspecify.annotations.Nullable;

/** Reads what holds for every minor faction: where the slots for them come from, and what changes the prices. */
final class WinningOverReader {
    private static final String SLOTS = """
            SELECT gives.path AS by, effect.value ->> '$.amount.value' AS amount, goal.value ->> '$.text' AS asks
            FROM derived_fields gives, json_each(gives.value) list, json_each(list.value, '$.effects') effect
            LEFT JOIN derived_fields goal ON goal.path = gives.path AND goal.field = 'targetText'
            WHERE gives.field = 'gives' AND effect.value ->> '$.effect' = 'SimulationEventEffect_UnlockProtectorateSlots'
            """;

    /**
     * An affinity starts an event that gives the first slots once, and marks the empire. A faction with a trait that sets the same mark from the
     * beginning never gets them.
     */
    private static final String AT_THE_START = """
            SELECT affinity.from_key AS faction, starts.to_path AS event
            FROM edges affinity
            JOIN edges starts ON starts.from_path = affinity.to_path AND starts.proof = 'proven'
                AND starts.to_category = 'EmpireEffectEventDefinition'
            WHERE affinity.from_category = 'FactionDefinition' AND affinity.json_pointer LIKE '/FactionAffinityReference/%'
                AND affinity.proof = 'proven' AND NOT EXISTS (
                    SELECT 1 FROM edges trait
                    JOIN edges mark ON mark.from_path = trait.to_path AND mark.proof = 'proven'
                    JOIN edges once ON once.to_path = mark.to_path AND once.from_path = starts.to_path AND once.proof = 'proven'
                    WHERE trait.from_path = affinity.from_path AND trait.json_pointer LIKE '/TraitReferences/%' AND trait.proof = 'proven')
            """;

    private static final String CHANGES = """
            SELECT action.value AS action, modifier.value ->> '$.value' AS times, giver.from_path AS by
            FROM derived_fields modifier
            JOIN json_each(modifier.value, '$.target.names') action
            JOIN edges giver ON giver.to_path = modifier.path AND giver.proof = 'proven'
            WHERE modifier.field = 'costModifier' AND modifier.value ->> '$.kind' IN ('action', 'constructible')
                AND modifier.value ->> '$.operation' = 'multiply'
            """;

    private static final Map<Way, String> ACTIONS = Map.of(
            Way.ASSIMILATION, "Assimilation", Way.BRIBE, "BribeVillage", Way.COHABITATION, "Cohabitation",
            Way.REBUILDING, "ConstructibleAction_RebuildVillage");
    /** The Necrophage have a record of their own for it, with the same price, and nothing changes that one. */
    private static final String REBUILDING = "ConstructibleActionDefinitions/ConstructibleAction_RebuildVillage.json";
    private static final String PRICE = """
            SELECT price.value ->> '$.words' AS words, rule.to_path AS formula
            FROM derived_fields price
            LEFT JOIN derived_links rule ON rule.path = price.path AND rule.field = price.field AND rule.place = '$.formula'
            WHERE price.field = 'productionCost' AND price.path = :path
            """;

    /** Two ways that a trait can shut, in the words of the file. */
    private static final String CANNOT_BRIBE = "CannotBribe";
    private static final String CANNOT_PARLEY = "CannotParley";
    private static final String SHUT = """
            SELECT name.value ->> '$.name' AS way, gives.path AS by
            FROM derived_fields gives
            JOIN json_each(gives.value) list
            JOIN json_each(list.value, '$.effects') effect
            JOIN json_each(effect.value, '$.names') name
            WHERE gives.field = 'gives' AND effect.value ->> '$.effect' = 'SimulationEventEffect_UnlockEmpireExoticAbilityFlags'
            """;

    /**
     * The bonus of a Protectorate starts from the relation of one empire with one minor faction, so what it counts is this one's. CROSS: first
     * what it counts, and then the words for that.
     */
    private static final String COUNTED = """
            SELECT DISTINCT words.text FROM edges bonus
            JOIN records effect ON effect.path = bonus.to_path, json_each(effect.json, '$.Effects') part,
                json_each(part.value, '$.PropertyEffects') change, json_each(change.value, '$.PropertyLocalName') counted
            CROSS JOIN edges word ON word.from_category = 'PropertyMapperCollection' AND word.from_key = counted.value AND word.json_pointer = '/Localization'
            JOIN texts words ON words.text_key = word.to_key AND words.ordinal = 0
            WHERE bonus.from_path IN (SELECT to_path FROM derived_links WHERE field = 'minorFactionTerms' AND place LIKE '$.traits%')
                AND bonus.proof = 'proven' AND effect.json ->> '$.startingType' LIKE '%.MinorFactionRelation,%'
            """;

    private static final String REWARDS = """
            SELECT DISTINCT to_path AS thing, path AS quest FROM derived_links WHERE field = 'questFlow' AND place LIKE '%.rewards[%'
            """;

    private record SlotRow(String by, @Nullable Integer amount, @Nullable String asks) {}

    private record Start(String faction, String event) {}

    private record ChangeRow(String action, @Nullable BigDecimal times, String by) {}

    private record Shut(String way, String by) {}

    private record Reward(String thing, String quest) {}

    private record PriceRow(String words, @Nullable String formula) {}

    /**
     * @param fromTheStart it is a trait that they begin with
     * @param quest        what gives the trait to them
     * @param onlyFor      an empty list means all factions
     */
    private record Haver(Ref by, boolean fromTheStart, Optional<Integer> era, Optional<Ref> quest, List<Ref> onlyFor) {}

    private final Export export;
    private final Catalogue catalogue;
    private final RichText texts;
    private final Factions factions;
    private final SourceReader sources;
    private final StoryReader stories;
    private final RiseReader rises;
    private final BadRecords bad;
    private final Map<String, List<String>> starts;
    private final Map<String, List<ChangeRow>> changes;
    private final Map<String, List<String>> rewards;

    WinningOverReader(Export export, Catalogue catalogue, RichText texts, Factions factions, SourceReader sources, StoryReader stories,
                      RiseReader rises) {
        this.export = export;
        this.catalogue = catalogue;
        this.texts = texts;
        this.factions = factions;
        this.sources = sources;
        this.stories = stories;
        this.rises = rises;
        bad = export.bad();
        starts = export.sql(AT_THE_START).query(Start.class).stream().collect(groupingBy(Start::event, mapping(Start::faction, toList())));
        changes = export.sql(CHANGES).query(ChangeRow.class).stream().collect(groupingBy(ChangeRow::action));
        rewards = export.sql(REWARDS).query(Reward.class).stream().collect(groupingBy(Reward::thing, mapping(Reward::quest, toList())));
        bad.reportIfNone("change of the price for an assimilation", changesOf(Way.ASSIMILATION).stream());
        bad.reportIfNone("change of the price for a bribe", changesOf(Way.BRIBE).stream());
        bad.reportIfNone("change of the price for rebuilding a village", changesOf(Way.REBUILDING).stream());
        bad.reportIfNone("reward of a quest", rewards.keySet().stream());
    }

    WinningOver read(Heroes heroes) {
        List<Slots> slots = export.sql(SLOTS).query(SlotRow.class).stream()
                .flatMap(row -> bad.leaveOutIfBad(row.by, "Protectorate Slots", () -> slots(row)).stream().flatMap(Optional::stream))
                .sorted(Comparator.comparing((Slots slot) -> slot.by().filter(by -> by.kind() == Kind.DEED).isPresent())
                        .thenComparing(slot -> slot.era().orElse(0)).thenComparing(slot -> slot.by().map(Ref::name).orElse(""))).toList();
        slots.stream().filter(slot -> slot.by().filter(by -> by.kind() == Kind.DEED).isPresent() && slot.asks().isEmpty())
                .forEach(slot -> bad.report(slot.by().orElseThrow() + " does not say what one has to do for a Protectorate Slot."));
        bad.reportIfNone("way to get a Protectorate Slot", slots.stream().filter(slot -> slot.by().isPresent()));
        bad.reportIfNone("faction that begins without a Protectorate Slot",
                slots.stream().filter(slot -> slot.by().isEmpty() && !slot.onlyFor().isEmpty()));
        List<Shut> shut = export.sql(SHUT).query(Shut.class).list();
        var bribes = new BribeReader(export, catalogue, factions);
        List<String> counted = export.sql(COUNTED).query(String.class).stream().flatMap(text -> texts.plain(text).stream()).distinct().toList();
        bad.reportIfNone("word for the villages that a Protectorate counts", counted.stream());
        return new WinningOver(slots, bad.leaveOutIfBad(REBUILDING, "price for rebuilding a village", this::rebuilding).orElse(null),
                without(CANNOT_BRIBE, shut), without(CANNOT_PARLEY, shut), bribes.free(), bribes.skills(heroes),
                new OtherMealReader(export, catalogue, texts, factions).read(), counted.size() == 1 ? Optional.of(counted.getFirst()) : Optional.empty());
    }

    private List<Ref> without(String way, List<Shut> shut) {
        List<String> traits = shut.stream().filter(one -> one.way.equals(way)).map(Shut::by).toList();
        List<Ref> without = factions.major().stream().filter(faction -> factions.traitsOf(faction).stream().anyMatch(traits::contains))
                .map(catalogue::withKey).sorted(Ref.BY_NAME).toList();
        bad.reportIfNone("faction with the trait " + way, without.stream());
        return without;
    }

    private Optional<Slots> slots(SlotRow row) {
        List<String> begin = starts.getOrDefault(row.by, List.of());
        return begin.isEmpty()
                ? haver(row.by).map(haver -> new Slots(row.amount, Optional.of(haver.by), haver.fromTheStart, haver.era, texts.read(row.asks), haver.onlyFor))
                : Optional.of(new Slots(row.amount, Optional.empty(), true, Optional.empty(), Optional.empty(), factions.onlyFor(begin)));
    }

    List<Change> changesOf(Way way) {
        return changes.getOrDefault(ACTIONS.get(way), List.of()).stream()
                .flatMap(row -> bad.leaveOutIfBad(row.by, "change of a price", () -> haver(row.by)
                        .map(haver -> new Change(row.times, haver.by, haver.era, haver.quest, haver.onlyFor))).stream().flatMap(Optional::stream))
                .sorted(Comparator.comparing(change -> change.by().name())).toList();
    }

    /** Empty for what no faction of the game can have, such as a trait for those that players make. */
    private Optional<Haver> haver(String path) {
        return catalogue.listedAt(path).flatMap(by -> switch (by.kind()) {
            case TECHNOLOGY -> Optional.of(new Haver(by, false, sources.of(path).era(), Optional.empty(), sources.onlyFor(path)));
            case TRAIT -> trait(by, path);
            case DEED -> Optional.of(new Haver(by, false, Optional.empty(), Optional.empty(), List.of()));
            default -> throw new IllegalStateException("The site does not know who can have a " + by.kind());
        });
    }

    /** They begin with it, or one of their quests gives it. */
    private Optional<Haver> trait(Ref by, String path) {
        List<String> begin = factions.withTrait(path);
        if (!begin.isEmpty()) {
            return Optional.of(new Haver(by, true, Optional.empty(), Optional.empty(), factions.onlyFor(begin)));
        }
        List<String> quests = rewards.getOrDefault(path, List.of());
        List<String> players = quests.stream().flatMap(quest -> stories.factionsOf(quest).stream()).distinct().toList();
        return players.isEmpty() ? Optional.empty() : Optional.of(new Haver(by, false, Optional.empty(),
                quests.stream().flatMap(quest -> catalogue.listedAt(quest).stream()).findFirst(), factions.onlyFor(players)));
    }

    private Price rebuilding() {
        PriceRow price = export.sql(PRICE).param("path", REBUILDING).query(PriceRow.class).optional()
                .orElseThrow(() -> new IllegalStateException("has none"));
        return new Price(Way.REBUILDING, price.words, catalogue.withKey("GameIndustry"), false, rises.of(price.formula, price.words),
                changesOf(Way.REBUILDING));
    }
}
