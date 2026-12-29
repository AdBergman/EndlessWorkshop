package ewshop.application.old;

import ewshop.domain.Ref;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Pattern;
import java.util.stream.Stream;

/**
 * Finds the faction that an old link means: by its key, by the word in its key, which was the name it had before, or by its name of today.
 */
public record OldFactions(List<Ref> factions) {
    /** What links called a faction until June 2026, before they held its key, and what the site understood as well. */
    private static final Map<String, String> OLD_WORDS = Map.of(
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

    /** @param old in capitals or not, with any signs between the words */
    public Optional<Ref> find(String old) {
        String wanted = letters(OLD_WORDS.getOrDefault(letters(old), old));
        return factions.stream().filter(faction -> words(faction).map(OldFactions::letters).anyMatch(wanted::equals)).findFirst();
    }

    private static Stream<String> words(Ref faction) {
        return Stream.of(faction.key(), faction.key().substring(faction.key().indexOf('_') + 1), faction.name());
    }

    /** The game has moved an apostrophe since, and links write names in their own way. */
    static String letters(String name) {
        return NO_LETTER_OR_DIGIT.matcher(name).replaceAll("").toLowerCase(Locale.ROOT);
    }
}
