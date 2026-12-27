package ewshop.core;

import java.util.Optional;

/**
 * A text ready to print is a list of these. They follow each other without a space.
 *
 * @param text empty for a lone icon, whose word already stands beside it
 * @param icon the game's name of an icon that stands before the text
 */
public record Piece(Optional<String> text, Optional<String> icon, Optional<Ref> link, boolean bold, boolean italic) {}
