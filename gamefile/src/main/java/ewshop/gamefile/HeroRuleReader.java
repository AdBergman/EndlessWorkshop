package ewshop.gamefile;

import static java.util.Comparator.comparing;

import ewshop.domain.Gift;
import ewshop.domain.HeroRules;
import ewshop.domain.HeroRules.Draft;
import ewshop.domain.HeroRules.Mercenaries;
import ewshop.domain.HeroRules.Rise;
import ewshop.domain.HeroRules.Seat;
import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.domain.Technologies;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** Reads the rules about getting heroes and using them. Where only the game's own record has a number, it counts in thousandths. */
final class HeroRuleReader {
    /** What a technology hands over is known already. */
    private static final String DEEDS_WITH_A_DRAFT = """
            SELECT deed.path, goal.value ->> '$.text' AS text, effect.value ->> '$.amount.value' AS amount,
                effect.value ->> '$.level.value' AS from_level, effect.value ->> '$.maxLevel' AS to_level
            FROM derived_fields kind
            JOIN derived_fields deed ON deed.path = kind.path AND deed.field = 'gives', json_each(deed.value) list,
                json_each(list.value, '$.effects') effect
            LEFT JOIN derived_fields goal ON goal.path = deed.path AND goal.field = 'targetText'
            WHERE kind.field = 'recordKind' AND kind.value ->> '$.kind' = 'deed' AND effect.value ->> '$.effect' = 'SimulationEventEffect_DrawHeroes'
            """;

    /** No record names the market. But the game has a line for the rule that opens it, and a District has this rule. */
    private static final String OPENS_THE_MARKET = """
            SELECT DISTINCT district.from_path FROM edges line
            JOIN edges district ON district.to_key = line.from_key AND district.proof = 'proven'
                AND district.json_pointer LIKE '/OwnDescriptorReferences/%'
            WHERE line.to_key = '%Effect_District_TradingPost_00LocalisationOverride_MercenariesUnlock' AND line.proof = 'proven'
                AND line.from_category = 'DescriptorMapperCollection'
            """;

    /** 2 × Tidefalls - 1. */
    private static final String LEVEL_ON_THE_MARKET = """
            SELECT (json ->> '$.ConstantStack[0].RawValue' - json ->> '$.ConstantStack[1].RawValue') / 1000.0 AS first,
                json ->> '$.ConstantStack[0].RawValue' / 1000.0 AS more
            FROM records WHERE path = 'HeroRpnDefinition/Hero_Marketplace_Level.json' AND json -> '$.RpnOperationStack' = '[10,11,2,10,1]'
                AND json -> '$.VariableNameStack' = '["RecessNumber"]'
            """;

    /** 15 + 10 × Level. */
    private static final String UPKEEP_OF_A_MERCENARY = """
            SELECT (effect.value ->> '$.ConstantStack[0].RawValue' + effect.value ->> '$.ConstantStack[1].RawValue') / 1000.0 AS first,
                effect.value ->> '$.ConstantStack[1].RawValue' / 1000.0 AS more
            FROM records rule, json_each(rule.json, '$.Effects') part, json_each(part.value, '$.PropertyEffects') effect
            WHERE rule.path = 'HeroTrait_Descriptor/Effect_HeroTrait_Mercenary.json' AND effect.value ->> '$.TargetProperty' = 'UnitUpkeep'
                AND part.value -> '$.Path.PropertyToFollow' = '["HeroUnit"]' AND json_array_length(part.value, '$.Path.Validations') = 0
                AND effect.value ->> '$.ToTargetOperation' = 0 AND effect.value -> '$.RpnOperationStack' = '[10,10,9,2,0]'
                AND effect.value -> '$.PropertyLocalName' = '["Level"]'
            """;

    private static final String CHANGE_IN_THE_COUNCIL = """
            SELECT price.value ->> '$.numbers.base' AS first, price.value ->> '$.numbers.perEarlier' AS more
            FROM derived_fields prices, json_each(prices.value) price
            WHERE prices.field = 'basePrices' AND price.value ->> '$.price' = 'councilReassignment' AND price.value ->> '$.currency' = 'Dust'
            """;

    private static final String LEVEL_FOR_A_HAVEN = """
            SELECT effect.value ->> '$.ConstantStack[0].RawValue' / 1000.0 AS first, 0 AS more
            FROM records rule, json_each(rule.json, '$.Effects') part, json_each(part.value, '$.PropertyEffects') effect
            WHERE rule.path = 'HeroDescriptor/Effect_Base_Hero.json' AND effect.value ->> '$.TargetProperty' = 'PartnerDenHeroLevelThreshold'
                AND effect.value ->> '$.ToTargetOperation' = 0 AND json_array_length(effect.value, '$.RpnOperationStack') = 0
            """;

    private static final String SEAT_NAMES = """
            SELECT seat.path, names.title AS name FROM derived_fields seat LEFT JOIN names ON names.path = seat.path
            WHERE seat.field = 'seatAccess'
            """;

    private record Deed(String path, @Nullable String text, @Nullable Integer amount, @Nullable Integer fromLevel,
                        @Nullable Integer toLevel) {}

    /** Both are always there; what lacks one is reported by the name of its rule. */
    private record Line(@Nullable BigDecimal first, @Nullable BigDecimal more) {}

    private record SeatName(String path, @Nullable String name) {}

    /** @param onlyWith the trait that an empire needs for it; null when every empire has it */
    private record SeatAccess(String words, @Nullable String onlyWith, @Nullable List<String> factions, List<Condition> opens) {}

    private record Condition(@Nullable String property, @Nullable Integer atLeast) {}

    private final Export export;
    private final Catalogue catalogue;
    private final RichText texts;
    private final BadRecords bad;

    HeroRuleReader(Export export, Catalogue catalogue, RichText texts) {
        export.needs("gives", "targetText", "basePrices");
        this.export = export;
        this.catalogue = catalogue;
        this.texts = texts;
        bad = export.bad();
    }

    HeroRules read(Technologies technologies) {
        Optional<Ref> market = one("District that opens the market of heroes", export.sql(OPENS_THE_MARKET).query(String.class).stream()
                .flatMap(district -> catalogue.listedAt(district).stream()).toList());
        return new HeroRules(drafts(technologies),
                new Mercenaries(market.orElse(null), rise("level of a hero on the market", LEVEL_ON_THE_MARKET),
                        rise("upkeep of a hero from the market", UPKEEP_OF_A_MERCENARY)),
                seats(), rise("price of a change in the Council", CHANGE_IN_THE_COUNCIL),
                Optional.ofNullable(rise("level that a hero needs for a Haven", LEVEL_FOR_A_HAVEN)).map(Rise::first).orElse(null));
    }

    private @Nullable Rise rise(String what, String sql) {
        return one(what, export.sql(sql).query(Line.class).list())
                .flatMap(line -> bad.leaveOutIfBad(what, "rule", () -> new Rise(line.first.intValueExact(), line.more.intValueExact()))).orElse(null);
    }

    /** Two rules of one kind would need another answer, so they are as unknown as none. */
    private <T> Optional<T> one(String what, List<T> found) {
        bad.reportIfNone(what, found.stream().filter(_ -> found.size() == 1));
        return found.size() == 1 ? Optional.of(found.getFirst()) : Optional.empty();
    }

    private @Nullable List<Draft> drafts(Technologies technologies) {
        Stream<Draft> researched = technologies.technologies().stream().flatMap(technology -> technology.gives().stream()
                .flatMap(gift -> gift.heroes().stream())
                .map(heroes -> new Draft(technology.ref(), technology.era(), Optional.empty(), heroes)));
        Stream<Draft> won = export.sql(DEEDS_WITH_A_DRAFT).query(Deed.class).stream()
                .flatMap(deed -> bad.leaveOutIfBad(deed.path, "Hero Draft", () -> new Draft(catalogue.page(deed.path), Optional.empty(),
                        texts.read(deed.text), new Gift.Heroes(deed.amount, deed.fromLevel,
                                deed.toLevel == null ? deed.fromLevel : deed.toLevel))).stream());
        List<Draft> all = Stream.concat(researched.sorted(comparing(draft -> draft.era().orElse(0))), won).toList();
        bad.reportIfNone("technology or deed that starts a Hero Draft", all.stream());
        return all.isEmpty() ? null : all;
    }

    private @Nullable List<Seat> seats() {
        Map<String, Map<String, String>> links = export.links("seatAccess");
        Map<String, SeatAccess> access = export.field("seatAccess", SeatAccess.class);
        List<Seat> seats = export.sql(SEAT_NAMES).query(SeatName.class).stream().filter(seat -> access.containsKey(seat.path))
                .flatMap(seat -> bad.leaveOutIfBad(seat.path, "seat", () ->
                        seat(seat.name, access.get(seat.path), links.getOrDefault(seat.path, Map.of()))).stream())
                .sorted(comparing((Seat seat) -> seat.monsoons().orElse(Integer.MAX_VALUE)).thenComparing(Seat::name)).toList();
        bad.reportIfNone("Monsoon that opens a seat in the Council", seats.stream().flatMap(seat -> seat.monsoons().stream()));
        return seats.isEmpty() ? null : seats;
    }

    private Seat seat(@Nullable String name, SeatAccess access, Map<String, String> links) {
        List<Ref> onlyFor = access.factions == null ? List.of()
                : IntStream.range(0, access.factions.size()).mapToObj(index -> catalogue.page(links.get("$.factions[" + index + "]"))).toList();
        if ((access.onlyWith == null) != onlyFor.isEmpty()) {
            throw new IllegalStateException("does not say who can have it");
        }
        return new Seat(name, access.opens.stream().filter(condition -> "MonsoonCount".equals(condition.property))
                .map(Condition::atLeast).findFirst(), onlyFor, access.words);
    }
}
