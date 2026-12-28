package ewshop.atelier;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toList;

import ewshop.core.Kind;
import ewshop.core.Piece;
import ewshop.core.Ref;
import ewshop.core.faction.FactionAction.Price;
import ewshop.core.faction.MinorFaction.Way;
import ewshop.core.faction.WinningOver;
import ewshop.core.faction.WinningOver.Change;
import ewshop.core.faction.WinningOver.Slots;
import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.jspecify.annotations.Nullable;

/** Reads what holds for every minor faction: where the slots for them come from, and what changes the prices. */
final class WinningOverReader {
    private static final String SLOTS = """
            SELECT gives.path AS by, effect.value ->> '$.amount.value' AS amount
            FROM derived_fields gives, json_each(gives.value) list, json_each(list.value, '$.effects') effect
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
            WHERE modifier.field = 'costModifier' AND modifier.value ->> '$.kind' = 'action' AND modifier.value ->> '$.operation' = 'multiply'
            """;

    private static final Map<Way, String> ACTIONS = Map.of(
            Way.ASSIMILATION, "Assimilation", Way.BRIBE, "BribeVillage", Way.COHABITATION, "Cohabitation");
    /** The Necrophage and the Severed Claws have a record of their own for it, with the same price. */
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

    private static final String FREE_BRIBE = "SELECT text FROM texts WHERE text_key = '%InvoiceContextFlagFreeCostFromCoralPresenceDescription'";

    private static final String REWARDS = """
            SELECT DISTINCT to_path AS thing, path AS quest FROM derived_links WHERE field = 'questFlow' AND place LIKE '%.rewards[%'
            """;

    private record SlotRow(String by, @Nullable Integer amount) {}

    private record Start(String faction, String event) {}

    private record ChangeRow(String action, @Nullable BigDecimal times, String by) {}

    private record Shut(String way, String by) {}

    private record Reward(String thing, String quest) {}

    private record PriceRow(String words, @Nullable String formula) {}

    /** @param onlyFor an empty list means all factions */
    private record Haver(Ref by, Optional<Integer> era, List<Ref> onlyFor) {}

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
        bad.reportIfNone("reward of a quest", rewards.keySet().stream());
    }

    WinningOver read() {
        List<Slots> slots = export.sql(SLOTS).query(SlotRow.class).stream()
                .flatMap(row -> bad.leaveOutIfBad(row.by, "Protectorate Slots", () -> slots(row)).stream().flatMap(Optional::stream))
                .sorted(Comparator.comparing((Slots slot) -> slot.by().filter(by -> by.kind() == Kind.DEED).isPresent())
                        .thenComparing(slot -> slot.era().orElse(0)).thenComparing(slot -> slot.by().map(Ref::name).orElse(""))).toList();
        bad.reportIfNone("way to get a Protectorate Slot", slots.stream().filter(slot -> slot.by().isPresent()));
        bad.reportIfNone("faction that begins without a Protectorate Slot",
                slots.stream().filter(slot -> slot.by().isEmpty() && !slot.onlyFor().isEmpty()));
        List<Shut> shut = export.sql(SHUT).query(Shut.class).list();
        Optional<List<Piece>> freeBribe = export.sql(FREE_BRIBE).query(String.class).optional().flatMap(texts::read);
        bad.reportIfNone("word about a bribe that costs nothing", freeBribe.stream());
        return new WinningOver(slots, bad.leaveOutIfBad(REBUILDING, "price for rebuilding a village", this::rebuilding).orElse(null),
                without(CANNOT_BRIBE, shut), without(CANNOT_PARLEY, shut), freeBribe);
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
        return begin.isEmpty() ? haver(row.by).map(haver -> new Slots(row.amount, Optional.of(haver.by), haver.era, haver.onlyFor))
                : Optional.of(new Slots(row.amount, Optional.empty(), Optional.empty(), factions.onlyFor(begin)));
    }

    List<Change> changesOf(Way way) {
        return changes.getOrDefault(ACTIONS.get(way), List.of()).stream()
                .flatMap(row -> bad.leaveOutIfBad(row.by, "change of a price", () -> haver(row.by)
                        .map(haver -> new Change(row.times, haver.by, haver.era, haver.onlyFor))).stream().flatMap(Optional::stream))
                .sorted(Comparator.comparing(change -> change.by().name())).toList();
    }

    /** Empty for what no faction of the game can have, such as a trait for those that players make. */
    private Optional<Haver> haver(String path) {
        return catalogue.listedAt(path).flatMap(by -> switch (by.kind()) {
            case TECHNOLOGY -> Optional.of(new Haver(by, sources.of(path).era(), sources.onlyFor(path)));
            case TRAIT -> Optional.of(withTrait(path)).filter(some -> !some.isEmpty())
                    .map(some -> new Haver(by, Optional.empty(), factions.onlyFor(some)));
            case DEED -> Optional.of(new Haver(by, Optional.empty(), List.of()));
            default -> throw new IllegalStateException("The site does not know who can have a " + by.kind());
        });
    }

    /** They begin with it, or one of their quests gives it. */
    private List<String> withTrait(String path) {
        List<String> begin = factions.withTrait(path);
        return !begin.isEmpty() ? begin
                : rewards.getOrDefault(path, List.of()).stream().flatMap(quest -> stories.factionsOf(quest).stream()).distinct().toList();
    }

    private Price rebuilding() {
        PriceRow price = export.sql(PRICE).param("path", REBUILDING).query(PriceRow.class).single();
        return new Price(price.words, catalogue.withKey("GameIndustry"), rises.of(price.formula, price.words));
    }
}
