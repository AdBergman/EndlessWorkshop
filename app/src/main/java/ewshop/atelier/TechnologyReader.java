package ewshop.atelier;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.toMap;

import ewshop.core.Gift;
import ewshop.core.Gift.Heroes;
import ewshop.core.Kind;
import ewshop.core.Ref;
import ewshop.core.Source;
import ewshop.core.Technologies;
import ewshop.core.Technologies.EraStart;
import ewshop.core.Technology;
import ewshop.core.Things;
import ewshop.core.Unlock;
import ewshop.core.Unlock.Opens;
import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** Reads the technologies. This is the only place that knows how the export writes one. */
final class TechnologyReader {
    /**
     * What a technology opens and hands over: a row for each thing, and one for a gift that is no thing. The export names the record of
     * everything but an action. That is found by its title, which is the same text.
     */
    private static final String HANDED_OVER = """
            SELECT gives.path AS technology, effect.value ->> '$.effect' AS effect, coalesce(link.to_path, action.from_path) AS thing,
                   link.to_category AS category,
                   words.title, words.description,
                   effect.value ->> '$.amount.value' AS amount, effect.value ->> '$.amount.words' AS rule, formula.to_path AS formula,
                   effect.value ->> '$.level.value' AS from_level, effect.value ->> '$.maxLevel' AS to_level
            FROM derived_fields gives
            JOIN json_each(gives.value) list
            JOIN json_each(list.value, '$.effects') effect
            LEFT JOIN json_each(effect.value, '$.records') record
            LEFT JOIN derived_links link ON link.path = gives.path AND link.field = 'gives'
                AND link.place = '$[' || list.key || '].effects[' || effect.key || '].records[' || record.key || '].key'
            LEFT JOIN derived_links formula ON formula.path = gives.path AND formula.field = 'gives'
                AND formula.place = '$[' || list.key || '].effects[' || effect.key || '].amount.formula'
            LEFT JOIN edges action ON effect.value ->> '$.effect' = 'SimulationEventEffect_UnlockAction' AND action.proof = 'proven'
                AND action.from_category = 'ActionTypeUIMappers' AND action.json_pointer = '/RawTitle'
                AND action.to_key = effect.value ->> '$.names[0].title'
            LEFT JOIN names words ON words.path = coalesce(link.to_path, action.from_path) AND words.visibility = 'public'
            WHERE gives.field = 'gives' AND gives.category LIKE 'TechnologyDefinition%'
            ORDER BY gives.path, list.key, effect.key, record.key
            """;

    /** The export's word for a field is not always the one that players see: its Development is called Economy. */
    private static final String FIELDS = """
            SELECT technology.path AS technology, name.text AS name
            FROM derived_fields technology
            JOIN edges title ON title.from_category = 'TechnologyQuadrantUIMappers' AND title.json_pointer = '/RawTitle' AND title.proof = 'proven'
                AND title.from_key = 'TechnologyQuadrant' || (technology.value ->> '$.quadrant')
            JOIN texts name ON name.text_key = title.to_key AND name.ordinal = 0 AND name.unfinished = 0
            WHERE technology.field = 'quadrant'
            """;

    private static final String OTHER_TECHNOLOGIES = """
            SELECT link.from_path AS technology, link.to_path AS other, link.json_pointer LIKE '/Exclusive%' AS excluded
            FROM derived_fields technology
            JOIN edges link ON link.from_path = technology.path AND link.proof = 'proven' AND link.to_path IS NOT NULL
            WHERE technology.field = 'quadrant' AND (link.json_pointer LIKE '/TechnologyPrerequisite/%'
                OR link.json_pointer LIKE '/ExclusiveTechnologyPrerequisite/%')
            ORDER BY link.id
            """;

    /** Everything that has a change of prices by which research costs less: also buildings, treaties and rewards. */
    private static final String CHEAPER_RESEARCH = """
            SELECT DISTINCT link.from_path
            FROM derived_fields change
            JOIN edges link ON link.to_path = change.path AND link.proof = 'proven'
            WHERE change.field = 'costModifier' AND change.value ->> '$.kind' = 'research'
                AND change.value ->> '$.operation' = 'multiply' AND change.value ->> '$.value' < 1
            """;

    /** Effects that a player reads as a sentence. They come with the lines of the technology. */
    private static final Set<String> SENTENCES = Set.of("SimulationEventEffect_AddEmpireExoticDiplomaticAbility",
            "SimulationEventEffect_AddEmpireUnitAbility", "SimulationEventEffect_AddOrRemoveInfluence", "SimulationEventEffect_ApplyCostModifier",
            "SimulationEventEffect_ApplyDescriptor", "SimulationEventEffect_UnlockEmpireExoticAbilityFlags",
            "SimulationEventEffect_UnlockProtectorateSlots", "SimulationEventEffect_UpgradeAllRoads");

    private record HandedOver(String technology, String effect, @Nullable String thing, @Nullable String category,
                              @Nullable String title, @Nullable String description,
                              @Nullable String amount, @Nullable String rule, @Nullable String formula, @Nullable String fromLevel,
                              @Nullable String toLevel) {}

    private record Other(String technology, String other, boolean excluded) {}

    private record Field(String technology, String name) {}

    /** @param prices the first is the price of a player's first technology; null when Atelier cannot work them out */
    private record TechnologyCost(@Nullable List<Integer> prices) {
        TechnologyCost {
            if (prices != null && prices.isEmpty()) {
                throw new IllegalArgumentException("has a list of prices without a price");
            }
        }
    }

    private final Catalogue catalogue;
    private final RichText texts;
    private final Factions factions;
    private final SourceReader sources;
    private final BadRecords bad;
    private final Map<String, String> fields;
    private final Map<String, TechnologyCost> costs;
    private final Map<String, List<HandedOver>> handedOver;
    private final Map<String, List<Other>> others;
    private final Set<String> evolvedUnits;
    private final Set<String> cheaperResearch;
    private final RuleTables rules;
    private final List<EraStart> eras;
    private final List<Catalogue.Entry> listed;
    private final int fromTheStart;

    TechnologyReader(Export export, Catalogue catalogue, RichText texts, Factions factions, SourceReader sources, List<EraStart> eras) {
        export.needs("quadrant", "gives");
        this.catalogue = catalogue;
        this.texts = texts;
        this.factions = factions;
        this.sources = sources;
        bad = export.bad();
        listed = catalogue.all().stream().filter(entry -> entry.listed() && entry.ref().kind() == Kind.TECHNOLOGY).toList();
        fromTheStart = fromTheStart(); // first, so that a technology with another mistake still counts
        fields = export.sql(FIELDS).query(Field.class).stream().collect(toMap(Field::technology, Field::name));
        costs = export.field("technologyCost", TechnologyCost.class);
        handedOver = export.sql(HANDED_OVER).query(HandedOver.class).stream().collect(groupingBy(HandedOver::technology));
        others = export.sql(OTHER_TECHNOLOGIES).query(Other.class).stream().collect(groupingBy(Other::technology));
        evolvedUnits = export.links("evolvesFrom").keySet();
        cheaperResearch = export.sql(CHEAPER_RESEARCH).query(String.class).set();
        rules = new RuleTables(export);
        this.eras = eras;
    }

    private int fromTheStart() {
        List<List<Source>> ways = listed.stream()
                .flatMap(entry -> bad.leaveOutIfBad(entry.path(), "sources", () -> sources.of(entry.path()).ways()).stream()).toList();
        int count = Technologies.fromTheStart(ways, factions.major());
        if (count == 0) {
            bad.report("The game data file does not say with which technologies a faction begins, so the lowest prices of Era 1 are too low.");
        }
        return count;
    }

    Technologies read(Things things) {
        List<List<Integer>> priceLists = listed.stream().flatMap(entry -> prices(entry.path()).stream()).distinct()
                .sorted(Comparator.comparing(List::getFirst)).toList();
        List<Technology> technologies = listed.stream()
                .flatMap(entry -> bad.leaveOutIfBad(entry.path(), "technology", () -> technology(entry, things, priceLists)).stream())
                .sorted(Comparator.comparing(Technology::ref, Ref.BY_NAME)).toList();
        return new Technologies(technologies, priceLists, eras);
    }

    private Technology technology(Catalogue.Entry entry, Things things, List<List<Integer>> priceLists) {
        String path = entry.path();
        SourceReader.Availability available = sources.of(path);
        Optional<List<Integer>> prices = prices(path);
        if (prices.isEmpty()) {
            bad.report("The game data file does not know the price of " + path);
        }
        List<HandedOver> handed = handedOver.getOrDefault(path, List.of());
        return Technology.builder()
                .ref(entry.ref())
                .era(available.era())
                .field(fields.get(path))
                .onlyFor(sources.onlyFor(path))
                .priceList(isResearched(available) ? prices.map(priceLists::indexOf) : Optional.empty())
                .lowestPrice(available.era().flatMap(era -> prices.flatMap(list -> lowestPrice(era, list))))
                .unlocks(handed.stream().flatMap(one -> unlock(one).stream()).toList())
                .gives(handed.stream().flatMap(one -> gift(one).stream()).toList())
                .makesResearchCheaper(Stream.concat(Stream.of(path), handed.stream().map(HandedOver::thing)).filter(Objects::nonNull)
                        .filter(cheaperResearch::contains).flatMap(one -> catalogue.at(one).stream()).distinct().toList())
                .effects(things.find(entry.ref().key()).orElseThrow().effects())
                .requires(others(path, false))
                .excludes(others(path, true))
                .sources(available.ways())
                .lore(texts.read(entry.lore()))
                .build();
    }

    private Optional<List<Integer>> prices(String path) {
        return Optional.ofNullable(costs.get(path)).map(TechnologyCost::prices);
    }

    /** The rest is given by a quest, finished. Its record still has a price, but nobody ever pays it. */
    private static boolean isResearched(SourceReader.Availability available) {
        return available.era().isPresent() || available.ways().stream().anyMatch(way -> way.opens().equals(Optional.of(Source.Opens.RESEARCH)));
    }

    private Optional<Integer> lowestPrice(int era, List<Integer> prices) {
        Optional<Integer> lowest = Technologies.lowestPrice(era, prices, fromTheStart, eras);
        if (lowest.isEmpty()) {
            bad.report("The game data file does not say when Era " + era + " begins, so its technologies are shown without a lowest price.");
        }
        return lowest;
    }

    private Optional<Unlock> unlock(HandedOver one) {
        return switch (one.effect) {
            case "SimulationEventEffect_UnlockAction" -> Optional.of(unlock(one, Opens.ACTION));
            case "SimulationEventEffect_UnlockConstructible" -> Optional.of(unlock(one, opens(one)));
            default -> Optional.empty();
        };
    }

    private Opens opens(HandedOver one) {
        if ("ConverterDefinitions".equals(one.category)) {
            return Opens.CONVERSION;
        }
        if (catalogue.at(one.thing).filter(ref -> ref.kind() == Kind.CONSTRUCTION_ACTION).isPresent()) {
            return Opens.ACTION;
        }
        return evolvedUnits.contains(one.thing) ? Opens.EVOLUTION : Opens.BUILD;
    }

    private Unlock unlock(HandedOver one, Opens opens) {
        Optional<Ref> thing = catalogue.at(one.thing);
        Optional<String> name = thing.isPresent() ? Optional.empty() : texts.plain(one.title);
        if (thing.isEmpty() && name.isEmpty()) {
            throw new IllegalStateException("opens something without a name: " + one.thing);
        }
        boolean needsWords = opens == Opens.ACTION || opens == Opens.CONVERSION;
        return new Unlock(opens, thing, name, needsWords ? texts.read(one.description) : Optional.empty());
    }

    private Optional<Gift> gift(HandedOver one) {
        return switch (one.effect) {
            case "SimulationEventEffect_LootEquipment", "SimulationEventEffect_AddEmpirePermanentFactionTrait" ->
                    Optional.of(Gift.of(catalogue.at(one.thing)
                            .orElseThrow(() -> new IllegalStateException("gives something without a page: " + one.thing))));
            case "SimulationEventEffect_DrawHeroes" -> Optional.of(Gift.of(new Heroes(
                    whole(one.amount), whole(one.fromLevel), whole(one.toLevel == null ? one.fromLevel : one.toLevel))));
            case "SimulationEventEffect_AddOrRemoveMoney" ->
                    Optional.of(Gift.ofDust(one.rule == null ? String.valueOf(whole(one.amount)) : one.rule, rules.of(one.formula)));
            default -> {
                if (!SENTENCES.contains(one.effect) && !one.effect.startsWith("SimulationEventEffect_Unlock")) {
                    bad.report("The site does not know what a technology gives with " + one.effect + ", so " + one.technology + " does not say it.");
                }
                yield Optional.empty();
            }
        };
    }

    private static int whole(String number) {
        return new BigDecimal(number).intValueExact();
    }

    private List<Ref> others(String path, boolean excluded) {
        Stream<Other> wanted = others.getOrDefault(path, List.of()).stream().filter(other -> other.excluded == excluded);
        return wanted.map(other -> catalogue.at(other.other)
                .orElseThrow(() -> new IllegalStateException("names a technology without a page: " + other.other))).toList();
    }
}
