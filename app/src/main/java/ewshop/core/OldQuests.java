package ewshop.core;

import static java.nio.charset.StandardCharsets.UTF_8;

import ewshop.core.quest.Quest;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.UncheckedIOException;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Properties;
import java.util.stream.Collectors;

/**
 * Finds the quest that an old link means.
 *
 * @param partners the key of the quest that the old site showed for one that no player can reach, by the key of that one
 */
public record OldQuests(Map<String, Quest> quests, Map<String, String> partners) {

    public static OldQuests of(List<Quest> quests) {
        return new OldQuests(quests.stream().collect(Collectors.toUnmodifiableMap(quest -> quest.ref().key(), quest -> quest)), readPartners());
    }

    private static Map<String, String> readPartners() {
        var partners = new Properties();
        try (var file = new InputStreamReader(OldQuests.class.getResourceAsStream("partners-of-old-quests.properties"), UTF_8)) {
            partners.load(file);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        return partners.stringPropertyNames().stream().collect(Collectors.toUnmodifiableMap(key -> key, partners::getProperty));
    }

    /** @return itself when a player can get it, then its partner, then itself although nobody can. Empty when the game has no such quest */
    public Optional<Ref> find(String key) {
        Optional<Quest> itself = Optional.ofNullable(quests.get(key));
        return itself.filter(Quest::reachable)
                .or(() -> Optional.ofNullable(partners.get(key)).map(quests::get)).or(() -> itself).map(Quest::ref);
    }
}
