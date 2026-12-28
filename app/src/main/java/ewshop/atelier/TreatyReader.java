package ewshop.atelier;

import ewshop.core.Kind;
import ewshop.core.Ref;
import ewshop.core.Thing;
import ewshop.core.Things;
import ewshop.core.Treaty;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.jspecify.annotations.Nullable;

/** Reads the treaties. The export says their rules and prices in whole sentences. */
final class TreatyReader {
    private record Price(String words) {}

    private record Condition(String type) {}

    private record Terms(List<Condition> conditions, @Nullable String words, List<String> ends, @Nullable String endsWords) {}

    private record Forbidden(List<String> relations, @Nullable String words) {}

    private final Catalogue catalogue;
    private final BadRecords bad;
    private final Map<String, Price> prices;
    private final Map<String, Terms> terms;
    private final Map<String, Forbidden> forbidden;

    TreatyReader(Export export, Catalogue catalogue) {
        this.catalogue = catalogue;
        bad = export.bad();
        prices = export.field("treatyPrice", Price.class);
        terms = export.field("treatyTerms", Terms.class);
        forbidden = export.field("forbiddenRelations", Forbidden.class);
    }

    List<Treaty> read(Things things) {
        return catalogue.listed(Kind.TREATY).stream()
                .flatMap(entry -> bad.leaveOutIfBad(entry.path(), "treaty",
                        () -> treaty(entry.path(), things.find(entry.ref().key()).orElseThrow())).stream())
                .sorted(Comparator.comparing(Treaty::ref, Ref.BY_NAME)).toList();
    }

    private Treaty treaty(String path, Thing thing) {
        Terms asked = terms.get(path);
        Forbidden closed = forbidden.get(path);
        return new Treaty(thing.ref(), thing.text(), prices.get(path).words, sentence(asked.conditions, asked.words),
                sentence(closed.relations, closed.words), sentence(asked.ends, asked.endsWords), thing.effects());
    }

    /** A rule that the export could not put into words must not look like no rule. */
    private static Optional<String> sentence(List<?> rule, @Nullable String words) {
        if (!rule.isEmpty() && words == null) {
            throw new IllegalStateException("has a rule without words: " + rule);
        }
        return Optional.ofNullable(words);
    }
}
