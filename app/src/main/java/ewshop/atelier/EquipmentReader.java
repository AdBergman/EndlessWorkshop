package ewshop.atelier;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toList;

import ewshop.core.Equipment;
import ewshop.core.Item;
import ewshop.core.Item.Rarity;
import ewshop.core.Item.Sale;
import ewshop.core.Item.Type;
import ewshop.core.Kind;
import ewshop.core.LootPlace;
import ewshop.core.Ref;
import ewshop.core.Things;
import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.SortedMap;
import java.util.TreeMap;
import org.jspecify.annotations.Nullable;

/** Reads the equipment of heroes. This is the only place that knows how the export writes an item. */
final class EquipmentReader {
    private static final Map<String, Type> TYPES = Map.of(
            "EquipmentType_Accessory", Type.ACCESSORY, "EquipmentType_Armor", Type.ARMOR, "EquipmentType_Bow", Type.BOW,
            "EquipmentType_Consumable", Type.CONSUMABLE, "EquipmentType_Exotic", Type.EXOTIC, "EquipmentType_OneHanded", Type.ONE_HANDED,
            "EquipmentType_Pet", Type.PET, "EquipmentType_TwoHanded", Type.TWO_HANDED);

    private static final Map<String, Rarity> RARITIES = Map.of(
            "HeroEquipmentRarity_Common", Rarity.COMMON, "HeroEquipmentRarity_Uncommon", Rarity.UNCOMMON,
            "HeroEquipmentRarity_Rare", Rarity.RARE, "HeroEquipmentRarity_Legendary", Rarity.LEGENDARY);

    /** The names of the numbers of a hero, as the game calls them inside. */
    private static final Map<String, String> NUMBERS = Map.of(
            "DamageReductionFlat", "defense", "LandSpeed", "movement", "Strength", "might", "Dexterity", "determination",
            "Intellect", "intuition", "Constitution", "resilience");

    /**
     * The export has the bonus of an item only as lines of text. So the lines say what the game shows, and the game's own record how much.
     * The game counts in thousandths there. Without a number here, the bonus is not a plain addition.
     */
    private static final String BONUSES = """
            WITH effects AS (
                SELECT rule.path, effect.value ->> '$.TargetProperty' AS property,
                    CASE WHEN effect.value ->> '$.ToTargetOperation' = 0 AND json_array_length(effect.value, '$.RpnOperationStack') = 0
                        AND json_array_length(effect.value, '$.ConstantStack') = 1 THEN effect.value ->> '$.ConstantStack[0].RawValue' END AS amount
                FROM records rule, json_each(rule.json, '$.Effects') part, json_each(part.value, '$.PropertyEffects') effect
                WHERE rule.category = 'HeroEquipment_Descriptor')
            SELECT item.from_path AS item, line.value ->> '$.key' AS property, effects.amount AS thousandths
            FROM edges item
            JOIN derived_fields shown ON shown.path = item.to_path AND shown.field = 'tooltipLines', json_each(shown.value) line
            LEFT JOIN effects ON effects.path = item.to_path AND effects.property = line.value ->> '$.key'
            WHERE item.to_category = 'HeroEquipment_Descriptor' AND item.proof = 'proven' AND line.value ->> '$.state' = 'rendered'
            """;

    private static final String LINKS = """
            SELECT link.from_path AS item, link.to_path AS target
            FROM derived_fields item JOIN edges link ON link.from_path = item.path AND link.proof = 'proven' AND link.to_path IS NOT NULL
            WHERE item.field = 'equipmentClass'
            ORDER BY link.id
            """;

    private record Bonus(String item, String property, @Nullable BigDecimal thousandths) {}

    private record Link(String item, String target) {}

    private record EquipmentClass(String type, String rarity) {}

    private record AttackRange(int tiles) {}

    private record MarketValue(int value, boolean salable) {}

    private record Uniqueness(String value) {}

    private final Catalogue catalogue;
    private final RichText texts;
    private final SourceReader sources;
    private final AbilityReader abilities;
    private final LootReader loot;
    private final BadRecords bad;
    private final Map<String, EquipmentClass> classes;
    private final Map<String, AttackRange> ranges;
    private final Map<String, MarketValue> values;
    private final Map<String, Uniqueness> uniqueness;
    private final Map<String, List<Bonus>> bonuses;
    private final Map<String, List<String>> links;

    EquipmentReader(Export export, Catalogue catalogue, RichText texts, SourceReader sources, AbilityReader abilities) {
        this.catalogue = catalogue;
        this.texts = texts;
        this.sources = sources;
        this.abilities = abilities;
        loot = new LootReader(export, catalogue, texts);
        bad = export.bad();
        classes = export.field("equipmentClass", EquipmentClass.class);
        ranges = export.field("attackRange", AttackRange.class);
        values = export.field("marketValue", MarketValue.class);
        uniqueness = export.field("uniqueness", Uniqueness.class);
        bonuses = export.sql(BONUSES).query(Bonus.class).stream().collect(groupingBy(Bonus::item));
        links = export.sql(LINKS).query(Link.class).stream().collect(groupingBy(Link::item, mapping(Link::target, toList())));
        bad.reportIfNone("bonus of an item", bonuses.values().stream());
    }

    Equipment read(Things things) {
        List<Catalogue.Entry> listed = catalogue.listed(Kind.EQUIPMENT);
        SortedMap<String, LootPlace> places = loot.places(listed.stream().flatMap(entry -> sources.loot(entry.path()).stream()));
        List<String> tables = List.copyOf(places.keySet());
        List<Item> items = listed.stream()
                .flatMap(entry -> bad.leaveOutIfBad(entry.path(), "item", () -> item(entry, tables)).stream())
                .sorted(Comparator.comparing(Item::ref, Ref.BY_NAME)).toList();
        List<Ref> used = items.stream().flatMap(item -> item.abilities().stream()).toList();
        bad.reportIfNone("ability of an item", used.stream());
        return new Equipment(items, abilities.explain(used.stream(), things), List.copyOf(places.values()));
    }

    private Item item(Catalogue.Entry entry, List<String> tables) {
        String path = entry.path();
        EquipmentClass group = classes.get(path);
        return Item.builder()
                .ref(entry.ref())
                .type(known(TYPES, group.type))
                .rarity(known(RARITIES, group.rarity))
                .bonus(bonus(path))
                .range(Optional.ofNullable(ranges.get(path)).map(AttackRange::tiles))
                .abilities(links.getOrDefault(path, List.of()).stream().flatMap(target -> catalogue.at(target).stream())
                        .filter(ref -> ref.kind() == Kind.ABILITY).toList())
                .sale(sale(values.get(path)))
                .onePerEmpire(isOnePerEmpire(uniqueness.get(path)))
                .loot(sources.loot(path).stream().map(table -> tables.indexOf(table.path())).filter(index -> index >= 0).distinct().sorted().toList())
                .sources(sources.of(path).ways())
                .text(texts.read(entry.description()))
                .build();
    }

    private Map<String, Integer> bonus(String path) {
        var bonus = new TreeMap<String, Integer>();
        for (Bonus one : bonuses.getOrDefault(path, List.of())) {
            BigDecimal thousandths = Objects.requireNonNull(one.thousandths, "The site cannot say how much " + one.property + " it adds");
            if (bonus.put(known(NUMBERS, one.property), thousandths.movePointLeft(3).intValueExact()) != null) {
                throw new IllegalStateException("adds " + one.property + " twice");
            }
        }
        return bonus;
    }

    /** Without a value, the export could not read it. */
    private static Optional<Sale> sale(@Nullable MarketValue value) {
        return value == null ? Optional.of(new Sale(null)) : Optional.of(value).filter(MarketValue::salable).map(one -> new Sale(one.value));
    }

    private static boolean isOnePerEmpire(@Nullable Uniqueness uniqueness) {
        if (uniqueness != null && !uniqueness.value.equals("onePerEmpire")) {
            throw new IllegalArgumentException("The site does not know the word " + uniqueness.value);
        }
        return uniqueness != null;
    }

    private static <T> T known(Map<String, T> ours, String word) {
        return Optional.ofNullable(ours.get(word)).orElseThrow(() -> new IllegalArgumentException("The site does not know the word " + word));
    }
}
