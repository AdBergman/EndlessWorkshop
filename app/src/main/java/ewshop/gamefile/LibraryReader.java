package ewshop.gamefile;

import ewshop.domain.Approval.BuiltFirst;
import ewshop.domain.Approval.Stage;
import ewshop.domain.ApprovalAction.Price;
import ewshop.domain.EffectLine;
import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.domain.Technologies;
import ewshop.domain.Technology;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/**
 * Reads what a Library of the Tahuks needs. It is no District: an army builds an Observatory, and that is made into a Library. Nothing in the
 * file leads from a line about Libraries to their price or to the technology, so only here the site knows the names of them.
 */
final class LibraryReader {
    private static final String LIBRARY = "GameLibrary";
    private static final String OBSERVATORY = "GameObservatory";
    private static final Map<String, String> PRICES = Map.of(OBSERVATORY, "tahukObservatory", LIBRARY, "tahukLibrary");
    private static final Map<String, String> TURNS = Map.of(OBSERVATORY, "ObservatoryConstructionDuration", LIBRARY, "LibraryConstructionDuration");

    private static final String PRICE = """
            SELECT rules.path, price.value ->> '$.currency' AS currency, price.value ->> '$.numbers.base' AS base,
                price.value ->> '$.numbers.perEarlier' IS NOT NULL AS rises
            FROM derived_fields rules, json_each(rules.value) price
            WHERE rules.field = 'basePrices' AND price.value ->> '$.price' = :price AND base IS NOT NULL
            """;

    /** The game says of it: "Unlocks evolutions of Observatory". */
    private static final String ABILITY = "CanEvolveObservatory";
    private static final String GIVES_THE_ABILITY = """
            SELECT DISTINCT gives.key FROM derived_fields gives, json_each(gives.value) list, json_each(list.value, '$.effects') effect,
                json_each(effect.value, '$.names') name
            WHERE gives.field = 'gives' AND name.value ->> '$.name' = :ability
            """;

    private record PriceRow(String path, @Nullable String currency, BigDecimal base, boolean rises) {}

    private final Export export;
    private final Catalogue catalogue;
    private final CostReader costs;
    private final RuleNumbers numbers;

    LibraryReader(Export export, Catalogue catalogue, CostReader costs) {
        this.export = export;
        this.catalogue = catalogue;
        this.costs = costs;
        numbers = new RuleNumbers(export);
    }

    /** Empty when no line is about a Library. What is missing in the file is missing in the answer too, and reported. */
    Optional<BuiltFirst> neededFor(List<EffectLine> lines, Technologies technologies) {
        return term(LIBRARY).filter(library -> lines.stream().anyMatch(line -> line.words().endsWith(" on " + library.name()))).map(_ -> {
            List<Stage> stages = Stream.of(OBSERVATORY, LIBRARY).flatMap(key -> term(key).flatMap(this::stage).stream()).toList();
            Optional<Technology> opener = opener(technologies);
            export.bad().reportIfNone("technology that gives " + ABILITY, opener.stream());
            return new BuiltFirst(stages, opener.map(Technology::ref), opener.flatMap(Technology::era));
        });
    }

    private Optional<Ref> term(String key) {
        return catalogue.listed(Kind.TERM).stream().map(Catalogue.Entry::ref).filter(ref -> ref.key().equals(key)).findFirst();
    }

    private Optional<Stage> stage(Ref thing) {
        List<PriceRow> found = export.sql(PRICE).param("price", PRICES.get(thing.key())).query(PriceRow.class).list();
        export.bad().reportIfNone("price called " + PRICES.get(thing.key()), found.stream());
        return found.stream().findFirst().flatMap(row -> export.bad().leaveOutIfBad(row.path, "price of a " + thing.name(), () ->
                new Stage(thing, new Price(row.base, row.rises, currency(row.currency)),
                        numbers.added(row.path, TURNS.get(thing.key())).map(BigDecimal::intValueExact))));
    }

    private Ref currency(String word) {
        return catalogue.listed(Kind.RESOURCE).stream().map(Catalogue.Entry::ref).filter(ref -> ref.name().equals(word)).findFirst()
                .orElseGet(() -> costs.currency(word));
    }

    /** Only one: with two of them nobody could say which one it takes. */
    private Optional<Technology> opener(Technologies technologies) {
        List<String> givers = export.sql(GIVES_THE_ABILITY).param("ability", ABILITY).query(String.class).list();
        List<Technology> openers = technologies.technologies().stream().filter(one -> givers.contains(one.ref().key())).toList();
        return openers.stream().filter(_ -> openers.size() == 1).findFirst();
    }
}
