package ewshop.encyclopedia;

import ewshop.core.Ref;
import ewshop.core.codex.Entry.Cause;
import ewshop.core.codex.Relation.Lasts;
import ewshop.core.codex.Relation.Reach;
import ewshop.core.codex.Status;
import ewshop.core.codex.Status.End;
import java.util.List;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * When a status ends. The entry of the Codex says the same: {@code frontend/src/codex/entry/ends.ts}. Both are tested with the cases of
 * {@code sameWords.json} beside it.
 */
final class Endings {
    private static final int FEW = 3;
    private static final String ROUND_BEGINS = "at the start of the round";
    private static final String ROUND_ENDS = "at the end of the round";
    private static final String OWN_TURN = "it is the turn of this Unit's empire";
    private static final Pattern NO_EFFECT_YET = Pattern.compile("^this Unit does not have the effect of ");
    private static final Pattern NO_ENEMY = Pattern.compile("^no enemy Unit stands beside this Unit$");
    private static final Pattern FEWER_ENEMIES = Pattern.compile("^the number of enemy Units beside this Unit is at most (\\d+)$");
    private static final Pattern NO_HELPER = Pattern.compile("^no friendly Unit beside the acting Unit has the status (.+)$");

    private Endings() {}

    /** From its own rules and from what brings it. */
    static List<String> of(Status status, List<Cause> broughtBy) {
        List<End> ends = status.ends().orElse(List.of());
        Optional<String> usual = byRule(status).or(() -> status.inBattle() ? withTheBattle(broughtBy, ends)
                : Optional.of("It stays until something takes it away.").filter(_ -> status.forGood()));
        boolean isKnown = usual.isPresent() || !ends.isEmpty() || status.turns().isPresent()
                || broughtBy.stream().anyMatch(cause -> cause.forGood() || cause.turns().isPresent());
        return isKnown ? usual.stream().toList() : List.of("How long it stays: Not known.");
    }

    /**
     * When the game takes a status away, whatever has brought it. Empty where it has no such rule, and where the game's own lines tell of it:
     * "When moving during Battle: Removes Heavy Strike".
     */
    static Optional<String> byRule(Status status) {
        List<End> ends = status.ends().orElse(List.of());
        if (has(ends, ROUND_ENDS, "it is not the turn of this Unit's empire")) {
            return Optional.of("It ends at the latest when the enemy's Battle Round ends.");
        }
        // Every Unit that has it hears of a hit, whoever hits whom.
        if (has(ends, "after the hit") && has(ends, ROUND_ENDS, OWN_TURN)) {
            return Optional.of("It ends for all friendly Units after the first hit, and at the latest with this Unit's own Battle Round.");
        }
        if (has(ends, ROUND_BEGINS, OWN_TURN)) {
            return Optional.of("It ends when this Unit's next Battle Round begins, or earlier when something takes it away.");
        }
        // An attack brings an effect of the same name with it, which goes only after this has been asked.
        boolean asksInItsOwnRound = ends.stream()
                .anyMatch(end -> end.on() == Reach.ITSELF && end.when().equals(ROUND_BEGINS) && end.onlyIf().contains(OWN_TURN));
        if (asksInItsOwnRound && asks(ends, NO_EFFECT_YET).isPresent()) {
            return Optional.of("It ends when one of this Unit's own Battle Rounds begins. After an attack it holds for the whole next one.");
        }
        return byWhoStandsBesideIt(ends);
    }

    private static Optional<String> byWhoStandsBesideIt(List<End> ends) {
        return asks(ends, NO_ENEMY).map(_ -> "an enemy Unit stands")
                .or(() -> asks(ends, FEWER_ENEMIES).map(fewer -> Integer.parseInt(fewer.group(1)) + 1 + " or more enemy Units stand"))
                .or(() -> asks(ends, NO_HELPER).map(helper -> "a friendly Unit with the status " + helper.group(1) + " stands"))
                .map(who -> "It stays as long as " + who + " beside this Unit.");
    }

    private static boolean has(List<End> ends, String when, String... onlyIf) {
        return ends.contains(new End(when, List.of(onlyIf), Reach.ITSELF));
    }

    private static Optional<Matcher> asks(List<End> ends, Pattern condition) {
        return ends.stream().flatMap(end -> end.onlyIf().stream()).map(condition::matcher).filter(Matcher::find).findFirst();
    }

    /** Where a few of the causes differ from the others, their names are said. */
    private static Optional<String> withTheBattle(List<Cause> causes, List<End> ends) {
        List<String> forRound = names(causes, Lasts.ROUND);
        List<String> forBattle = names(causes, Lasts.BATTLE);
        if (forRound.isEmpty() && forBattle.isEmpty()) {
            return Optional.empty();
        }
        // Whoever hits a Unit with it uses it up.
        boolean endsWithAHit = ends.stream().anyMatch(end -> end.on() == Reach.TARGET && end.when().equals("after the hit"));
        String stop = endsWithAHit ? ", or earlier with a hit that uses it." : ".";
        if (forBattle.isEmpty()) {
            return Optional.of("It ends with the Battle Round" + stop);
        }
        if (forRound.isEmpty()) {
            return Optional.of(endsWithAHit ? "It ends with the Battle" + stop : "It stays until the Battle ends or something takes it away.");
        }
        if (forBattle.size() <= Math.min(FEW, forRound.size())) {
            return Optional.of("It ends with the Battle Round (" + EntryWords.inOneSentence(forBattle, "or") + ": with the Battle)" + stop);
        }
        return Optional.of(forRound.size() <= FEW
                ? "It ends with the Battle (" + EntryWords.inOneSentence(forRound, "or") + ": with the Battle Round)" + stop
                : "It ends with the Battle Round or with the Battle: that depends on what brings it.");
    }

    private static List<String> names(List<Cause> causes, Lasts lasting) {
        return causes.stream().filter(cause -> cause.lasts().equals(Optional.of(lasting))).map(Cause::by).map(Ref::name).distinct().toList();
    }
}
