package ewshop.core.codex;

import static java.util.Comparator.comparing;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.joining;

import ewshop.core.EffectLine;
import ewshop.core.Piece;
import ewshop.core.Ref;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * The game's tooltips link its words, but print a status as plain text: "Applies Slowed II to targeted Units". Only a status that has to do with
 * the thing by the game's rules becomes a link, so an ordinary word that is also the name of one stays what it is.
 */
final class StatusNames {
    private final Map<String, List<Ref>> byName;
    private final Pattern names;

    StatusNames(Collection<Ref> statuses) {
        byName = statuses.stream().distinct().collect(groupingBy(Ref::name));
        // "Slowed I" is also the beginning of "Slowed II".
        String oneOfThem = byName.keySet().stream().sorted(comparing(String::length).reversed()).map(Pattern::quote).collect(joining("|"));
        names = Pattern.compile("(?<!\\w)(?:" + oneOfThem + ")(?!\\w)", Pattern.UNICODE_CHARACTER_CLASS);
    }

    EffectLine linkedIn(EffectLine line) {
        return new EffectLine(linkedIn(line.text()), line.under(), line.really(), line.notInTooltip(), line.noSuchEffect(), line.change());
    }

    private List<Piece> linkedIn(List<Piece> text) {
        return byName.isEmpty() ? text : text.stream().flatMap(piece -> linkedIn(piece).stream()).toList();
    }

    private List<Piece> linkedIn(Piece piece) {
        String words = piece.text().orElse("");
        if (piece.link().isPresent() || !names.matcher(words).find()) {
            return List.of(piece);
        }
        var pieces = new ArrayList<Piece>();
        int done = 0;
        for (Matcher found = names.matcher(words); found.find(); done = found.end()) {
            List<Ref> statuses = byName.get(found.group());
            // Two of the same name: nothing says which one is meant.
            Optional<Ref> link = statuses.size() == 1 ? Optional.of(statuses.getFirst()) : Optional.empty();
            add(pieces, piece, words.substring(done, found.start()), Optional.empty());
            add(pieces, piece, found.group(), link);
        }
        add(pieces, piece, words.substring(done), Optional.empty());
        return pieces;
    }

    /** The icon stands before the first of them. */
    private static void add(List<Piece> pieces, Piece from, String words, Optional<Ref> link) {
        if (!words.isEmpty()) {
            pieces.add(new Piece(Optional.of(words), pieces.isEmpty() ? from.icon() : Optional.empty(), link, from.bold(), from.italic()));
        }
    }
}
