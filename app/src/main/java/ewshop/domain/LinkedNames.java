package ewshop.domain;

import static java.util.Comparator.comparing;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.joining;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * The game's tooltips link its words, but print a status as plain text: "Applies Slowed II to targeted Units". Only the name of one that has to
 * do with the thing by the game's rules becomes a link, so an ordinary word that is also the name of a status stays what it is.
 */
public final class LinkedNames {
    private final Map<String, List<Ref>> byName;
    private final Pattern names;

    public LinkedNames(Collection<Ref> things) {
        byName = things.stream().distinct().collect(groupingBy(Ref::name));
        // "Slowed I" is also the beginning of "Slowed II".
        String oneOfThem = byName.keySet().stream().sorted(comparing(String::length).reversed()).map(Pattern::quote).collect(joining("|"));
        names = Pattern.compile("(?<!\\w)(?:" + oneOfThem + ")(?!\\w)", Pattern.UNICODE_CHARACTER_CLASS);
    }

    public List<EffectLine> in(List<EffectLine> lines) {
        return byName.isEmpty() ? lines
                : lines.stream().map(line -> line.withText(line.text().stream().flatMap(piece -> cut(piece).stream()).toList())).toList();
    }

    private List<Piece> cut(Piece piece) {
        String words = piece.text().orElse("");
        if (piece.link().isPresent() || !names.matcher(words).find()) {
            return List.of(piece);
        }
        var pieces = new ArrayList<Piece>();
        int done = 0;
        for (Matcher found = names.matcher(words); found.find(); done = found.end()) {
            List<Ref> meant = byName.get(found.group());
            add(pieces, piece, words.substring(done, found.start()));
            // Two of the same name: nothing says which one is meant.
            add(pieces, meant.size() == 1 ? piece.withLink(Optional.of(meant.getFirst())) : piece, found.group());
        }
        add(pieces, piece, words.substring(done));
        return pieces;
    }

    /** The icon stands before the first of them. */
    private static void add(List<Piece> pieces, Piece like, String words) {
        if (!words.isEmpty()) {
            pieces.add(like.withText(Optional.of(words)).withIcon(pieces.isEmpty() ? like.icon() : Optional.empty()));
        }
    }
}
