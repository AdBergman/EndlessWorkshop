package ewshop.application.search;

import ewshop.application.search.Entry.Line;
import java.util.Comparator;
import java.util.Optional;

/** @param line the one with the words, or if they are not in the lines, the first */
record Match(Entry entry, Fit fit, Optional<Line> line) {

    /** Best first. */
    enum Fit {
        WHOLE_NAME, START_OF_NAME, WORDS_IN_NAME, INSIDE_NAME,
        /** "Lantern unit" or "Lantern infantry": at least one word is only there. */
        KIND_OR_FACTION,
        SIDE_BY_SIDE_IN_A_LINE, WORDS_IN_A_LINE,
        /** Only its key has it: {@link Keys}. */
        KEY;

        /** The words begin like those that were typed, and they are about the thing itself. */
        boolean isGood() {
            return this == WHOLE_NAME || this == START_OF_NAME || this == WORDS_IN_NAME || this == KIND_OR_FACTION;
        }
    }

    /** Of the lines the short ones come first: they say little else. */
    static final Comparator<Match> BEST_FIRST = Comparator.comparing(Match::fit)
            .thenComparing(match -> match.fit.compareTo(Fit.KIND_OR_FACTION) > 0 ? match.line.orElseThrow().text().length() : 0);

    static Match of(Entry entry, Fit fit) {
        return new Match(entry, fit, entry.firstWords());
    }
}
