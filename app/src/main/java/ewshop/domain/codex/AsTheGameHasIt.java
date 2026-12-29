package ewshop.domain.codex;

import ewshop.domain.Piece;
import java.util.List;
import java.util.Optional;
import lombok.With;

/**
 * What some of the game's texts say of a thing, where this site says otherwise. It is still told, or whoever has read it in the game would
 * look for it here in vain.
 *
 * @param otherName what they call it: "Forced March"
 * @param outOfDate an explanation that is not true any more, by the game's own data
 */
public record AsTheGameHasIt(Optional<String> otherName, @With Optional<List<Piece>> outOfDate) {

    /** The game says the same as the site. */
    public boolean isTheSame() {
        return otherName.isEmpty() && outOfDate.isEmpty();
    }

    /** @param heading of the text */
    public record OutOfDate(String heading, List<Piece> text) {}

    /** "The game also calls it: Forced March." */
    public Optional<String> alsoCalled() {
        return otherName.map(name -> "The game also calls it: " + name + ".");
    }

    public Optional<OutOfDate> glossary() {
        return outOfDate.map(text -> new OutOfDate("The game's glossary, out of date", text));
    }
}
