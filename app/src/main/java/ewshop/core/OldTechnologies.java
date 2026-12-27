package ewshop.core;

import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Pattern;

/**
 * Finds the technology that a saved build or an old link means. They hold a key, or a name if they are from before February 2026. Several
 * technologies can have the same name, each for other factions, so a name only says enough together with the faction of the build.
 */
public record OldTechnologies(List<Technology> technologies) {
    /** The keys that the game has dropped since June 2026, all of them of the Necrophages, and the names they had. The names live on. */
    private static final Map<String, String> NAMES_OF_DROPPED_KEYS = Map.of(
            "Necrophage_Technology_03_v2", "Fencing",
            "Necrophage_Technology_04_v2", "Workshop",
            "Necrophage_Technology_05_v2", "Currency",
            "Necrophage_Technology_06_v2", "Scientific Charter",
            "Necrophage_Technology_07_v2", "Voice of the Masses",
            "Necrophage_Technology_09_v2", "Keystones",
            "Necrophage_Technology_10_v2", "Markets");

    /** What builds and links called a faction until June 2026, before they held its key. */
    private static final Map<String, String> OLD_WORDS_FOR_FACTIONS = Map.of(
            "aspects", "Faction_Aspect",
            "kin", "Faction_KinOfSheredyn",
            "lords", "Faction_LastLord",
            "necrophages", "Faction_Necrophage",
            "tahuk", "Faction_Mukag");

    private static final Pattern NO_LETTER_OR_DIGIT = Pattern.compile("[^\\p{L}\\d]+");

    /**
     * @param faction the faction that the build is for: its key, or the word that the site used before
     * @return empty when the game no longer has this technology
     */
    public Optional<Technology> find(String faction, String keyOrName) {
        Optional<Technology> withThisKey = technologies.stream().filter(technology -> technology.ref().key().equals(keyOrName)).findFirst();
        return withThisKey.or(() -> findByName(factionKey(faction), NAMES_OF_DROPPED_KEYS.getOrDefault(keyOrName, keyOrName)));
    }

    private static String factionKey(String saved) {
        return OLD_WORDS_FOR_FACTIONS.getOrDefault(letters(saved), saved);
    }

    private Optional<Technology> findByName(String faction, String name) {
        List<Technology> namesakes = technologies.stream().filter(technology -> letters(technology.ref().name()).equals(letters(name))).toList();
        Optional<Technology> ofTheFaction = namesakes.stream().filter(technology -> technology.isFor(faction)).findFirst();
        return ofTheFaction.or(() -> namesakes.size() == 1 ? Optional.of(namesakes.getFirst()) : Optional.empty());
    }

    /** The game has moved an apostrophe since, and links write names in their own way. */
    private static String letters(String name) {
        return NO_LETTER_OR_DIGIT.matcher(name).replaceAll("").toLowerCase(Locale.ROOT);
    }
}
