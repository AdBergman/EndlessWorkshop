package ewshop.atelier;

import static java.util.stream.Collectors.toMap;

import ewshop.core.Kind;
import ewshop.core.Ref;
import ewshop.core.Thing;
import ewshop.core.Things;
import ewshop.core.Treaty;
import ewshop.core.Treaty.Condition;
import ewshop.core.Treaty.Giver;
import ewshop.core.Treaty.Influence;
import ewshop.core.Treaty.Side;
import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** Reads the treaties. The export says their rules and prices in whole sentences, and the same once more in parts. */
final class TreatyReader {
    private static final String FACTS = """
            SELECT path, json ->> '$.IsBilateral' AS bilateral, json ->> '$.IsTemporary' AS temporary, json ->> '$.Duration' AS duration
            FROM records WHERE path IN (SELECT path FROM derived_fields WHERE field = 'treatyPrice')
            """;

    private record Facts(String path, @Nullable Integer bilateral, @Nullable Integer temporary, @Nullable Integer duration) {}

    private record Change(String plain) {}

    private record Amount(BigDecimal base, BigDecimal perOpinion, BigDecimal lowest, BigDecimal highest, @Nullable BigDecimal most,
                          List<Change> changes) {
        Influence toPage() {
            return new Influence(base, perOpinion, lowest, highest, Optional.ofNullable(most), changes.stream().map(Change::plain).toList());
        }
    }

    private record Price(String words, Amount use, Boolean canCancel, @Nullable Amount cancel) {}

    private record Way(@Nullable Integer era, List<String> factions) {}

    /** @param givenBy only what a faction begins with, a trait or an affinity, has the two last */
    private record Asked(String side, String plain, Boolean absent, @Nullable List<String> factions, @Nullable List<Way> givenBy) {}

    private record Terms(List<Asked> conditions, @Nullable String words, List<Asked> orElse, Boolean eitherWay, List<String> ends,
                         @Nullable String endsWords) {}

    private record Forbidden(List<String> relations, @Nullable String words) {}

    private final Catalogue catalogue;
    private final BadRecords bad;
    private final Map<String, Facts> facts;
    private final Map<String, Price> prices;
    private final Map<String, Terms> terms;
    private final Map<String, Map<String, String>> termLinks;
    private final Map<String, Forbidden> forbidden;

    TreatyReader(Export export, Catalogue catalogue) {
        this.catalogue = catalogue;
        bad = export.bad();
        facts = export.sql(FACTS).query(Facts.class).stream().collect(toMap(Facts::path, one -> one));
        prices = export.field("treatyPrice", Price.class);
        terms = export.field("treatyTerms", Terms.class);
        termLinks = export.links("treatyTerms");
        List<Asked> asked = terms.values().stream().flatMap(one -> Stream.concat(one.conditions.stream(), one.orElse.stream())).toList();
        bad.reportIfNone("faction that a treaty asks for or shuts out", asked.stream().filter(one -> one.factions != null));
        List<Way> ways = asked.stream().flatMap(one -> Stream.ofNullable(one.givenBy).flatMap(List::stream)).toList();
        bad.reportIfNone("way to get what a treaty asks for", ways.stream());
        bad.reportIfNone("Era in which one gets what a treaty asks for", ways.stream().filter(way -> way.era != null));
        bad.reportIfNone("highest price of a treaty", prices.values().stream().flatMap(price -> Stream.of(price.use, price.cancel)
                .filter(amount -> amount != null && amount.most != null)));
        forbidden = export.field("forbiddenRelations", Forbidden.class);
    }

    List<Treaty> read(Things things) {
        List<Treaty> read = catalogue.listed(Kind.TREATY).stream()
                .flatMap(entry -> bad.leaveOutIfBad(entry.path(), "treaty",
                        () -> treaty(entry.path(), things.find(entry.ref().key()).orElseThrow())).stream())
                .sorted(Comparator.comparing(Treaty::ref, Ref.BY_NAME)).toList();
        bad.reportIfNone("thing that a treaty asks for",
                read.stream().flatMap(treaty -> treaty.conditions().stream()).filter(condition -> condition.thing().isPresent()));
        return read;
    }

    private Treaty treaty(String path, Thing thing) {
        Terms asked = terms.get(path);
        Forbidden closed = forbidden.get(path);
        Price price = prices.get(path);
        Facts fact = facts.get(path);
        return Treaty.builder()
                .ref(thing.ref())
                .text(thing.text())
                .signedByBoth(fact.bilateral == 1)
                .turns(fact.temporary == 1 ? Optional.of(fact.duration) : Optional.empty())
                .price(price.words)
                .toPropose(price.use.toPage())
                .toCancel(price.canCancel ? Optional.of(price.cancel.toPage()) : Optional.empty())
                .onlyIf(sentence(asked.conditions, asked.words))
                .conditions(conditions(path, "$.conditions", asked.conditions))
                .instead(conditions(path, "$.orElse", asked.orElse))
                .eitherWay(asked.eitherWay)
                .notWhile(sentence(closed.relations, closed.words))
                .notIn(closed.relations)
                .ends(sentence(asked.ends, asked.endsWords))
                .effects(EffectReader.TURNED_ROUND.equals(path) ? null : thing.effects())
                .build();
    }

    private List<Condition> conditions(String path, String list, List<Asked> all) {
        Map<String, String> links = termLinks.getOrDefault(path, Map.of());
        return IntStream.range(0, all.size()).mapToObj(index -> condition(all.get(index), links, list + "[" + index + "]")).toList();
    }

    private Condition condition(Asked asked, Map<String, String> links, String place) {
        List<Way> ways = asked.givenBy == null ? List.of() : asked.givenBy;
        return new Condition(asked.plain, Json.word(Side.values(), asked.side), catalogue.at(links.get(place + ".records[0]")), asked.absent,
                factions(asked.factions), IntStream.range(0, ways.size())
                        .mapToObj(way -> new Giver(catalogue.page(links.get(place + ".givenBy[" + way + "].key")),
                                Optional.ofNullable(ways.get(way).era), factions(ways.get(way).factions))).toList());
    }

    private List<Ref> factions(@Nullable List<String> keys) {
        return keys == null ? List.of() : keys.stream().map(catalogue::withKey).toList();
    }

    /** A rule that the export could not put into words must not look like no rule. */
    private static Optional<String> sentence(List<?> rule, @Nullable String words) {
        if (!rule.isEmpty() && words == null) {
            throw new IllegalStateException("has a rule without words: " + rule);
        }
        return Optional.ofNullable(words);
    }
}
