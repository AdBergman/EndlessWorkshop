package ewshop.core;

import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Finds the technology that a saved build or an old link means. They hold a key, or a name if they are from before February 2026. Several
 * technologies can have the same name, each for other factions, so a name only says enough together with the faction of the build.
 *
 * @param factions those that a player can choose
 */
public record OldTechnologies(List<Technology> technologies, List<Ref> factions) {
    /** The keys that the game has dropped since June 2026, all of them of the Necrophages, and the names they had. The names live on. */
    private static final Map<String, String> NAMES_OF_DROPPED_KEYS = Map.of(
            "Necrophage_Technology_03_v2", "Fencing",
            "Necrophage_Technology_04_v2", "Workshop",
            "Necrophage_Technology_05_v2", "Currency",
            "Necrophage_Technology_06_v2", "Scientific Charter",
            "Necrophage_Technology_07_v2", "Voice of the Masses",
            "Necrophage_Technology_09_v2", "Keystones",
            "Necrophage_Technology_10_v2", "Markets");

    /** What builds and links called a faction until June 2026, before they held its key, and what the site understood as well. */
    private static final Map<String, String> OLD_WORDS_FOR_FACTIONS = Map.of(
            "aspects", "Faction_Aspect",
            "kin", "Faction_KinOfSheredyn",
            "sheredyn", "Faction_KinOfSheredyn",
            "lord", "Faction_LastLord",
            "lords", "Faction_LastLord",
            "lastlords", "Faction_LastLord",
            "necro", "Faction_Necrophage",
            "necrophages", "Faction_Necrophage",
            "tahuk", "Faction_Mukag",
            "tahuks", "Faction_Mukag");

    private static final Pattern NO_LETTER_OR_DIGIT = Pattern.compile("[^\\p{L}\\d]+");

    public static OldTechnologies of(GameData game) {
        return new OldTechnologies(game.technologies().technologies(), game.things().majorFactions());
    }

    /** @param saved its key, also without "Faction_" and in small letters, or the word that the site used before */
    public Optional<Ref> faction(String saved) {
        String wanted = letters(OLD_WORDS_FOR_FACTIONS.getOrDefault(letters(saved), saved));
        return factions.stream().filter(faction -> Set.of(wanted, "faction" + wanted).contains(letters(faction.key()))).findFirst();
    }

    /** The name of a technology whose key the game has dropped. Empty for every other key, and for a name. */
    public static Optional<String> nameOfDroppedKey(String key) {
        return Optional.ofNullable(NAMES_OF_DROPPED_KEYS.get(key));
    }

    /**
     * @param faction the faction that the build is for, in any of the words of {@link #faction}
     * @return empty when the game no longer has this technology, and when the name alone does not say which one it is
     */
    public Optional<Technology> find(String faction, String keyOrName) {
        Optional<Technology> withThisKey = technologies.stream().filter(technology -> technology.ref().key().equals(keyOrName)).findFirst();
        return withThisKey.or(() -> findByName(faction, nameOfDroppedKey(keyOrName).orElse(keyOrName)));
    }

    private Optional<Technology> findByName(String faction, String name) {
        List<Technology> namesakes = technologies.stream().filter(technology -> letters(technology.ref().name()).equals(letters(name))).toList();
        Optional<Technology> ofTheFaction = faction(faction)
                .flatMap(known -> namesakes.stream().filter(technology -> technology.isFor(known.key())).findFirst());
        return ofTheFaction.or(() -> namesakes.size() == 1 ? Optional.of(namesakes.getFirst()) : Optional.empty());
    }

    /** The game has moved an apostrophe since, and links write names in their own way. */
    private static String letters(String name) {
        return NO_LETTER_OR_DIGIT.matcher(name).replaceAll("").toLowerCase(Locale.ROOT);
    }
}
