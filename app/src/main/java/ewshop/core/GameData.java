package ewshop.core;

import java.util.List;

/**
 * Everything the site knows about one version of the game. Read once at the start, never changed.
 *
 * @param leftOut the records and fields that could not be read, and why
 */
public record GameData(GameVersion version, Things things, Units units, Technologies technologies, Heroes heroes, Equipment equipment,
                       List<String> leftOut) {}
