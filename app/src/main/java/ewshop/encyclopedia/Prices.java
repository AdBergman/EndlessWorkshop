package ewshop.encyclopedia;

import static java.util.function.Predicate.not;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.joining;
import static java.util.stream.Collectors.toList;

import ewshop.core.Cost;
import ewshop.core.Ref;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

/** What a player pays for the first one. How a price goes on from there is explained on the site. */
final class Prices {
    private Prices() {}

    /** "from 60 Industry · 20 Glassteel", "Influence, by a rule". Empty without a price, or with one that is only a doubtful leftover. */
    static Optional<String> first(List<Cost> costs) {
        var byCurrency = costs.stream().filter(not(Cost::notConfirmed)).collect(groupingBy(Cost::currency, LinkedHashMap::new, toList()));
        return Optional.of(byCurrency.entrySet().stream().map(prices -> first(prices.getKey(), prices.getValue())).collect(joining(" · ")))
                .filter(not(String::isEmpty));
    }

    /** @param prices from their first Era on */
    private static String first(Ref currency, List<Cost> prices) {
        Cost first = prices.getFirst();
        boolean rises = prices.size() > 1 || first.grows().filter(growth -> !growth.by().isEmpty()).isPresent();
        return first.amount().or(() -> first.grows().map(Cost.Growth::from))
                .map(amount -> (rises ? "from " : "") + number(amount) + " " + currency.name()).orElse(currency.name() + ", by a rule");
    }

    /** "1,152", whatever language the server speaks. */
    static String number(int amount) {
        return String.format(Locale.ROOT, "%,d", amount);
    }
}
