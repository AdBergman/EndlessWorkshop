package ewshop.gamefile;

import ewshop.domain.quest.Amount.Count;
import ewshop.domain.quest.Amount.Table;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.jspecify.annotations.Nullable;

/** What a rule comes to for each Era or each Tidefall. The export has worked these out. */
final class RuleTables {
    private static final Map<String, Count> COUNTS = Map.of("EraLevel", Count.ERA, "RecessCount", Count.TIDEFALLS);

    /** @param steps null for a rule that has no table */
    private record Rule(@Nullable Steps steps) {}

    private record Steps(String count, Integer from, List<Integer> values, Boolean lastHolds) {}

    private final Map<String, Rule> rules;

    RuleTables(Export export) {
        rules = export.field("ruleForm", Rule.class);
    }

    /** @param rule its path. Without one, and for a rule that depends on something else, there is no table */
    Optional<Table> of(@Nullable String rule) {
        return Optional.ofNullable(rules.get(rule)).map(Rule::steps)
                .map(steps -> new Table(Json.word(COUNTS, steps.count), steps.from, steps.values, steps.lastHolds));
    }
}
