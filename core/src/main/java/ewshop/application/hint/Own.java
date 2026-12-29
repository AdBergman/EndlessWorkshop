package ewshop.application.hint;

import static java.util.function.Predicate.not;

import ewshop.domain.EffectLine;
import ewshop.domain.InWords;
import ewshop.domain.Piece;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;
import lombok.Builder;

/**
 * What the record of a thing adds to its hint, beside what its entry in the Codex says.
 *
 * @param kind    where it says more than the usual word: "Luxury resource"
 * @param more    behind the kind: "Era 1"
 * @param first   lines that stand before its effects
 * @param instead lines that stand there only where it has no effects
 * @param from    where it comes from
 */
@Builder
record Own(Optional<String> kind, List<String> more, List<EffectLine> first, List<EffectLine> instead, Optional<String> from) {
    static final Own NOTHING = start().build();

    static OwnBuilder start() {
        return builder().kind(Optional.empty()).more(List.of()).first(List.of()).instead(List.of()).from(Optional.empty());
    }

    /** Only the parts that say something. */
    @SafeVarargs
    static List<String> said(Optional<String>... parts) {
        return Stream.of(parts).flatMap(Optional::stream).toList();
    }

    /** "Unlocks Works and Remove Forest." Nothing, where there are no words to put behind it. */
    static List<EffectLine> sentence(String start, String words) {
        return words.isEmpty() ? List.of() : List.of(line(List.of(text(InWords.withAStop(start + " " + words)))));
    }

    /** "In the Council:" and what stands under it. */
    static List<EffectLine> under(String heading, List<EffectLine> lines) {
        return Optional.of(lines).filter(not(List::isEmpty)).stream()
                .flatMap(some -> Stream.concat(Stream.of(line(List.of(text(heading + ":")))), some.stream().map(line -> line.withUnder(true)))).toList();
    }

    static EffectLine line(List<Piece> text) {
        return new EffectLine(text, false, Optional.empty());
    }

    private static Piece text(String words) {
        return new Piece(Optional.of(words), Optional.empty(), Optional.empty(), false, false);
    }
}
