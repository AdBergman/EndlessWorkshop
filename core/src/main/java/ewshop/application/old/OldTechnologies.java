package ewshop.application.old;

import static ewshop.application.old.OldFactions.letters;

import ewshop.domain.GameData;
import ewshop.domain.Ref;
import ewshop.domain.Technology;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Finds the technology that an old link means. It holds a key, or a name if it is from before February 2026. Several technologies can have
 * the same name, each for other factions, so a name only says enough together with the faction of the link.
 *
 * @param factions those that a player can choose
 */
public record OldTechnologies(List<Technology> technologies, List<Ref> factions) {
    /** The keys that the game has dropped, or that only this site had, and the names they had. */
    private static final Map<String, String> NAMES_OF_DROPPED_KEYS = SavedList.read("names-of-dropped-keys.properties");

    public static OldTechnologies of(GameData game) {
        return new OldTechnologies(game.technologies().technologies(), game.things().majorFactions());
    }

    /** @param saved its key, also without "Faction_" and in small letters, or the word that the site used before */
    public Optional<Ref> faction(String saved) {
        return new OldFactions(factions).find(saved);
    }

    /** The name of a technology whose key is gone. Empty for every other key, and for a name. */
    public static Optional<String> nameOfDroppedKey(String key) {
        return Optional.ofNullable(NAMES_OF_DROPPED_KEYS.get(key));
    }

    public static Map<String, String> namesOfDroppedKeys() {
        return NAMES_OF_DROPPED_KEYS;
    }

    /**
     * @param faction the faction that the link is for, in any of the words of {@link #faction}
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
}
