package ewshop.domain;

/**
 * @param game        what players call it, such as 1.0.258
 * @param contentHash changes whenever the exported game data changes
 */
public record GameVersion(String game, String contentHash) {}
