package ewshop.core;

/** Everything the site knows about one version of the game. Read once at the start, never changed. */
public record GameData(GameVersion version) {}
