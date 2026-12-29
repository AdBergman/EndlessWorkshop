package ewshop.gamefile;

import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.domain.Thing;
import ewshop.domain.Things;
import ewshop.domain.Treaties;
import ewshop.domain.Treaty;
import ewshop.domain.Treaty.Condition;
import ewshop.domain.Treaty.Discount;
import ewshop.domain.Treaty.Giver;
import ewshop.domain.Treaty.Side;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** Reads the treaties. The export says their rules and prices in parts, each with its words. */
final class TreatyReader {
    private static final String FACTS = """
            SELECT path, json ->> '$.IsBilateral' AS bilateral, json ->> '$.IsTemporary' AS temporary, json ->> '$.Duration' AS duration,
                   json ->> '$.IsInstant' AS instant, json ->> '$.TargetDiplomaticState' AS brings
            FROM records WHERE path IN (SELECT path FROM derived_fields WHERE field = 'treatyPrice')
            """;
    private static final String TRUCE = "SELECT json ->> '$.TruceDuration' FROM records WHERE category = 'DiplomacySettingsDefinitionCollection'";
    private static final String OPINIONS = """
            SELECT path, json ->> '$.RangeMin' AS lowest, json ->> '$.RangeMax' AS highest, json ->> '$.RangeMaxType' AS withoutHighest FROM records
            WHERE category = 'PublicOpinionStateDefinitionCollection' AND lowest IS NOT NULL AND highest IS NOT NULL AND withoutHighest IS NOT NULL
            """;
    private static final String TRIBUTE = """
            SELECT price.value ->> '$.numbers.base' AS base, price.value ->> '$.numbers.perPoint' AS per_point,
                   price.value ->> '$.numbers.tidefallsPlus' AS tidefalls_plus, price.value ->> '$.numbers.most' AS most
            FROM derived_fields prices, json_each(prices.value) price
            WHERE prices.field = 'basePrices' AND price.value ->> '$.price' = 'surrender' AND price.value ->> '$.currency' = 'Dust'
                AND base IS NOT NULL AND per_point IS NOT NULL AND tidefalls_plus IS NOT NULL AND most IS NOT NULL
            """;

    /** Who has them: a councilor, a trait or a status. What nobody has is left out, and so is what has no page. */
    private static final String DISCOUNTS = """
            SELECT giver.from_path AS giver, change.value ->> '$.value' AS factor, lasts.value ->> '$.turns' AS turns,
                   change.value ->> '$.target.names' AS only
            FROM derived_fields change
            JOIN edges giver ON giver.to_path = change.path AND giver.proof = 'proven'
            LEFT JOIN derived_fields lasts ON lasts.path = giver.from_path AND lasts.field = 'statusDuration'
            WHERE change.field = 'costModifier' AND change.value ->> '$.kind' = 'diplomatic' AND change.value ->> '$.operation' = 'multiply'
                AND factor IS NOT NULL AND only IS NOT NULL
            ORDER BY json_array_length(only) > 0, factor, giver
            """;

    /** The file numbers the relations between two empires. The export writes this one as a word where a treaty forbids it. */
    private static final int TO_A_TRUCE = 7;
    private static final String TRUCE_FORBIDS_IT = "Truce";
    private static final String DEARER_IN_A_TRUCE = "truce";
    private static final String WAR_SCORE = "warScore";
    private static final String PUBLIC_OPINION = "publicOpinion";

    private record Facts(String path, @Nullable Integer bilateral, @Nullable Integer temporary, @Nullable Integer duration,
                         @Nullable Integer instant, @Nullable Integer brings) {}

    /**
     * Such as Very Low.
     *
     * @param withoutHighest 1 when its last point belongs to the next one. Where two of them meet, only one of them has it
     */
    private record Opinion(String path, int lowest, int highest, int withoutHighest) {}

    private record Change(String type, String plain) {}

    private record Paid(BigDecimal base, BigDecimal perPoint, int tidefallsPlus, BigDecimal most) {}

    private record Cheaper(String giver, BigDecimal factor, @Nullable Integer turns, String only) {}

    private record Amount(BigDecimal base, BigDecimal perOpinion, BigDecimal lowest, BigDecimal highest, @Nullable BigDecimal most,
                          List<Change> changes) {}

    private record Prices(Amount use, Boolean canCancel, @Nullable Amount cancel) {}

    private record Way(@Nullable Integer era, List<String> factions) {}

    /** @param givenBy only what a faction begins with, a trait or an affinity, has the two last */
    private record Asked(String type, String side, String plain, Boolean absent, @Nullable List<String> factions, @Nullable List<Way> givenBy) {}

    private record Terms(List<Asked> conditions, List<Asked> orElse, Boolean eitherWay, List<String> ends) {}

    private record Forbidden(List<String> relations) {}

    private final Catalogue catalogue;
    private final Factions factions;
    private final EffectReader effects;
    private final BadRecords bad;
    private final Map<String, Facts> facts;
    private final Map<String, Prices> prices;
    private final Map<String, Map<String, String>> priceLinks;
    private final Map<String, Terms> terms;
    private final Map<String, Map<String, String>> termLinks;
    private final Map<String, Forbidden> forbidden;
    private final Map<String, Opinion> opinions;
    private final Optional<Integer> truce;
    private final OpinionChanges opinionChanges;
    private final Optional<Treaty.Tribute> tribute;
    private final List<Cheaper> discounts;

    TreatyReader(Export export, Catalogue catalogue, Factions factions, EffectReader effects) {
        this.catalogue = catalogue;
        this.factions = factions;
        this.effects = effects;
        bad = export.bad();
        facts = export.sql(FACTS).query(Facts.class).toMap(Facts::path, one -> one);
        prices = export.field("treatyPrice", Prices.class);
        priceLinks = export.links("treatyPrice");
        terms = export.field("treatyTerms", Terms.class);
        termLinks = export.links("treatyTerms");
        List<Asked> asked = terms.values().stream().flatMap(one -> Stream.concat(one.conditions.stream(), one.orElse.stream())).toList();
        bad.reportIfNone("faction that a treaty asks for or shuts out", asked.stream().filter(one -> one.factions != null));
        List<Way> ways = asked.stream().flatMap(one -> Stream.ofNullable(one.givenBy).flatMap(List::stream)).toList();
        bad.reportIfNone("way to get what a treaty asks for", ways.stream());
        bad.reportIfNone("Era in which one gets what a treaty asks for", ways.stream().filter(way -> way.era != null));
        bad.reportIfNone("war score that a treaty asks for", asked.stream().filter(one -> one.type.equals(WAR_SCORE)));
        bad.reportIfNone("highest price of a treaty", prices.values().stream().flatMap(price -> Stream.of(price.use, price.cancel)
                .filter(amount -> amount != null && amount.most != null)));
        forbidden = export.field("forbiddenRelations", Forbidden.class);
        opinions = export.sql(OPINIONS).query(Opinion.class).toMap(Opinion::path, one -> one);
        truce = export.sql(TRUCE).query(Integer.class).stream().filter(turns -> turns != null).findFirst();
        bad.reportIfNone("treaty that brings a truce of so many turns",
                facts.values().stream().filter(this::bringsATruce).flatMap(_ -> truce.stream()));
        opinionChanges = new OpinionChanges(export);
        tribute = export.sql(TRIBUTE).query(Paid.class).optional().flatMap(paid -> bad.leaveOutIfBad("Tribute", "price of a surrender",
                () -> new Treaty.Tribute(catalogue.withKey("GameDust"), paid.base, paid.perPoint, paid.tidefallsPlus, paid.most)));
        bad.reportIfNone("price of a surrender", tribute.stream());
        discounts = export.sql(DISCOUNTS).query(Cheaper.class).list();
        bad.reportIfNone("discount on treaties", discounts.stream());
    }

    Treaties read(Things things) {
        List<Treaty> read = catalogue.listed(Kind.TREATY).stream()
                .flatMap(entry -> bad.leaveOutIfBad(entry.path(), "treaty",
                        () -> treaty(entry.path(), things.find(entry.ref().key()).orElseThrow())).stream())
                .sorted(Comparator.comparing(Treaty::ref, Ref.BY_NAME)).toList();
        bad.reportIfNone("thing that a treaty asks for",
                read.stream().flatMap(treaty -> treaty.conditions().stream()).filter(condition -> condition.thing().isPresent()));
        bad.reportIfNone("faction that pays another price for a treaty",
                read.stream().flatMap(treaty -> treaty.toPropose().changes().stream()).filter(change -> !change.factions().isEmpty()));
        bad.reportIfNone("public opinion that an empire can have", opinions.values().stream());
        return new Treaties(read, discounts.stream().flatMap(one -> bad.leaveOutIfBad(one.giver, "discount on treaties",
                () -> discount(one, read)).stream()).flatMap(Optional::stream).toList(),
                opinions.values().stream().mapToInt(Opinion::lowest).min().orElse(0),
                opinions.values().stream().mapToInt(Opinion::highest).max().orElse(0));
    }

    private Optional<Discount> discount(Cheaper one, List<Treaty> treaties) {
        List<String> keys = List.of(Json.read(one.only, String[].class));
        return catalogue.at(one.giver).map(giver -> new Discount(giver, BigDecimal.ONE.subtract(one.factor).movePointRight(2).intValueExact(),
                Optional.ofNullable(one.turns), treaties.stream().map(Treaty::ref).filter(treaty -> keys.contains(treaty.key())).toList()))
                .filter(found -> found.only().isEmpty() == keys.isEmpty());
    }

    private Treaty treaty(String path, Thing thing) {
        Terms asked = terms.get(path);
        List<String> notIn = forbidden.get(path).relations;
        Prices price = prices.get(path);
        Facts fact = facts.get(path);
        boolean endsByItself = fact.temporary == 1;
        boolean isOver = fact.instant == 1;
        return Treaty.builder()
                .ref(thing.ref())
                .text(thing.text())
                .alsoCalled(ByHand.inTheGame(thing.ref()).alsoCalled())
                .signedByBoth(fact.bilateral == 1)
                .turns(endsByItself && !isOver ? Optional.of(fact.duration) : Optional.empty())
                .turnsNotKnown(endsByItself && isOver)
                .truce(bringsATruce(fact) ? truce : Optional.empty())
                .toPropose(price(path, "$.use", price.use))
                .toRevoke(price.canCancel ? Optional.of(price(path, "$.cancel", price.cancel)) : Optional.empty())
                .conditions(conditions(path, "$.conditions", asked.conditions))
                .instead(conditions(path, "$.orElse", asked.orElse))
                .eitherWay(asked.eitherWay)
                .notIn(notIn)
                .ends(catalogue.pages(termLinks.getOrDefault(path, Map.of()), "$.ends[%d]", asked.ends.size()))
                .effects(thing.effects())
                .opinions(opinionChanges.of(path))
                .tribute(tribute.filter(_ -> asked.conditions.stream().anyMatch(one -> one.type.equals(WAR_SCORE))))
                .notCertain(notCertain(path, notIn, price.use))
                .build();
    }

    private boolean bringsATruce(Facts fact) {
        return fact.brings != null && fact.brings == TO_A_TRUCE;
    }

    /** What only a running game can tell. A reader who does not find it on the page would think that nobody looked. */
    private List<String> notCertain(String path, List<String> notIn, Amount price) {
        var sentences = new ArrayList<String>();
        if (effects.isUnclear(path)) {
            sentences.add("How much is not clear from the data.");
        }
        if (notIn.contains(TRUCE_FORBIDS_IT) && price.changes.stream().anyMatch(change -> change.type.equals(DEARER_IN_A_TRUCE))) {
            sentences.add("Not certain if it is possible in a truce: its rule forbids it, but it has a price for that.");
        }
        return sentences;
    }

    private Treaty.Price price(String path, String place, Amount amount) {
        Map<String, String> links = priceLinks.getOrDefault(path, Map.of());
        return new Treaty.Price(catalogue.withKey("GameInfluence"), amount.base, amount.perOpinion, amount.lowest, amount.highest, Optional.ofNullable(amount.most),
                IntStream.range(0, amount.changes.size()).mapToObj(index -> new Treaty.Change(amount.changes.get(index).plain,
                        Optional.ofNullable(links.get(place + ".changes[" + index + "].records[0]")).map(factions::withTrait).map(this::factions)
                                .orElse(List.of()))).toList());
    }

    private List<Condition> conditions(String path, String list, List<Asked> all) {
        Map<String, String> links = termLinks.getOrDefault(path, Map.of());
        return IntStream.range(0, all.size()).mapToObj(index -> condition(all.get(index), links, list + "[" + index + "]")).toList();
    }

    /** The game's own help says what the war score has to be. The file only has the name of a number for how much. */
    private Condition condition(Asked asked, Map<String, String> links, String place) {
        List<Way> ways = asked.givenBy == null ? List.of() : asked.givenBy;
        String record = links.get(place + ".records[0]");
        boolean isWarScore = asked.type.equals(WAR_SCORE);
        String text = isWarScore ? "your war score is " + (asked.absent ? "lower" : "higher") + " than theirs" : asked.plain;
        return new Condition(text, Json.word(Side.values(), asked.side), catalogue.at(record), asked.absent, factions(asked.factions),
                IntStream.range(0, ways.size())
                        .mapToObj(way -> new Giver(catalogue.page(links.get(place + ".givenBy[" + way + "].key")),
                                Optional.ofNullable(ways.get(way).era), factions(ways.get(way).factions))).toList(),
                asked.type.equals(PUBLIC_OPINION) ? Optional.of(endOfOpinion(record)) : Optional.empty(), isWarScore);
    }

    /** A page can only say "below" of the lowest one. */
    private int endOfOpinion(@Nullable String path) {
        Opinion opinion = opinions.get(path);
        if (opinion == null || opinion.withoutHighest != 1 || opinions.values().stream().anyMatch(other -> other.lowest < opinion.lowest)) {
            throw new IllegalStateException("asks for a public opinion that is not all below a number: " + path);
        }
        return opinion.highest;
    }

    private List<Ref> factions(@Nullable List<String> keys) {
        return keys == null ? List.of() : keys.stream().map(catalogue::withKey).toList();
    }
}
