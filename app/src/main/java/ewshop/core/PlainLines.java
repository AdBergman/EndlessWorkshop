package ewshop.core;

import ewshop.core.codex.Status;
import java.util.List;
import java.util.Optional;
import java.util.regex.Pattern;
import java.util.stream.Stream;

/**
 * The lines of a thing in words that a player can read and trust. Every page, the search and the encyclopedia get them like this, so that nobody
 * reads two different things about a status.
 */
final class PlainLines {
    private static final String ROUND_ENDS = "at the end of the round";
    /** "Recovers Health equal to 25% of the Damage dealt". */
    private static final Pattern IN_RETURN = Pattern.compile("^(Recovers|Gains) .*of the Damage dealt.*");

    private PlainLines() {}

    /** @param status what is known about it, if it is one */
    static Thing of(Thing thing, Optional<Status> status) {
        Thing plain = thing.withEffects(Formulas.asSentences(thing.effects()));
        return status.map(rules -> withoutAWrongEnd(rules.good() ? plain : plain.withEffects(sayingWho(plain.effects())), rules)).orElse(plain);
    }

    /**
     * What a bad status gives for Damage goes to whoever deals it, and not to the Unit that has the status. The game's lines leave that out. A
     * good one with such a line means its own Unit.
     */
    private static List<EffectLine> sayingWho(List<EffectLine> lines) {
        return lines.stream().map(line -> IN_RETURN.matcher(Formulas.words(line)).matches() ? line.withText(sayingWho(line)) : line).toList();
    }

    private static List<Piece> sayingWho(EffectLine line) {
        // Under a line such as "When this Unit is attacked:" it is clear who hits whom.
        String who = line.under() ? "The attacker " : "Whoever hits this Unit ";
        Piece first = line.text().getFirst();
        String does = first.text().orElse("").replaceFirst("^Recovers", "recovers").replaceFirst("^Gains", "gains");
        return Stream.concat(Stream.of(Formulas.withText(first, who + does)), line.text().stream().skip(1)).toList();
    }

    /** "When Battle Round ends: Removes Cumbersome", where the rules of the game take it away at another time: that only the game's text says. */
    private static Thing withoutAWrongEnd(Thing thing, Status status) {
        List<EffectLine> lines = thing.effects();
        if (status.ends().isEmpty() || status.ends().get().stream().anyMatch(end -> end.when().equals(ROUND_ENDS))) {
            return thing;
        }
        for (int index = 1; index < lines.size(); index++) {
            List<EffectLine> both = lines.subList(index - 1, index + 1);
            if (both.stream().map(Formulas::words).toList().equals(List.of("When Battle Round ends:", "Removes " + thing.ref().name()))) {
                return thing.withEffects(Stream.concat(lines.stream().limit(index - 1), lines.stream().skip(index + 1)).toList())
                        .withNever(Stream.concat(thing.never().stream(), both.stream().map(EffectLine::ofNoEffect)).toList());
            }
        }
        return thing;
    }
}
