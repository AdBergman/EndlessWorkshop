package ewshop.core;

import static java.nio.charset.StandardCharsets.UTF_8;

import java.io.IOException;
import java.io.InputStreamReader;
import java.io.UncheckedIOException;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Properties;
import java.util.Set;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/**
 * Finds the technology that a saved build or an old link means. They hold a key, or a name if they are from before February 2026. Several
 * technologies can have the same name, each for other factions, so a name only says enough together with the faction of the build.
 *
 * @param factions those that a player can choose
 */
public record OldTechnologies(List<Technology> technologies, List<Ref> factions) {
    /** The keys that the game has dropped, or that only this site had, and the names they had. */
    private static final Map<String, String> NAMES_OF_DROPPED_KEYS = readNamesOfDroppedKeys();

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

    private static Map<String, String> readNamesOfDroppedKeys() {
        var names = new Properties();
        try (var file = new InputStreamReader(OldTechnologies.class.getResourceAsStream("names-of-dropped-keys.properties"), UTF_8)) {
            names.load(file);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        return names.stringPropertyNames().stream().collect(Collectors.toUnmodifiableMap(key -> key, names::getProperty));
    }

    /** The name of a technology whose key is gone. Empty for every other key, and for a name. */
    public static Optional<String> nameOfDroppedKey(String key) {
        return Optional.ofNullable(NAMES_OF_DROPPED_KEYS.get(key));
    }

    public static Map<String, String> namesOfDroppedKeys() {
        return NAMES_OF_DROPPED_KEYS;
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
