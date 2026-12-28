package ewshop.atelier;

import java.util.List;
import java.util.Set;
import org.jspecify.annotations.Nullable;

/**
 * What must hold, in the words of the export.
 *
 * @param plain a whole sentence, such as "Only if you have a Hero"
 * @param never it waits for something that the game does not have
 */
record Conditions(String plain, @Nullable Boolean never, List<Condition> conditions) {
    private static final String ONLY_IF = "Only if ";
    private static final String IN_THE_TUTORIAL = "scenario";
    /** A note of the game to itself. The player cannot see it. */
    private static final String MARK = "with a mark the game does not name";

    /** The moment of an event is about an empire, and it always has to be the player's own. */
    private static final Set<String> ABOUT_THE_READER = Set.of("the empire is your empire", "the owner is your empire");

    /**
     * @param plain    without a beginning, such as "you have a Hero"
     * @param absent   it must not hold
     * @param records  that it names
     * @param factions that begin with the trait that it asks for
     */
    record Condition(String type, String plain, Boolean absent, List<String> records, @Nullable List<String> factions) {

        /** The keys of the factions, if the condition is about nothing else. */
        List<String> whomHePlays() {
            return type.equals("faction") ? records : type.equals("tag") && factions != null ? factions : List.of();
        }

        boolean isAboutTheReader() {
            return ABOUT_THE_READER.contains(plain);
        }

        boolean isAMark() {
            return plain.contains(MARK);
        }
    }

    /** What only comes in the tutorial never comes in a game, and the site is about the game. */
    static boolean isNever(@Nullable Conditions conditions) {
        return conditions != null && (Boolean.TRUE.equals(conditions.never)
                || conditions.conditions.stream().anyMatch(condition -> condition.type.equals(IN_THE_TUTORIAL) && !condition.absent));
    }

    /** Without the word that this is no tutorial. */
    static List<Condition> of(@Nullable Conditions conditions) {
        return conditions == null ? List.of()
                : conditions.conditions.stream().filter(condition -> !condition.type.equals(IN_THE_TUTORIAL)).toList();
    }

    /** The sentence without its beginning. */
    static String words(String plain) {
        return plain.startsWith(ONLY_IF) ? plain.substring(ONLY_IF.length()) : plain;
    }
}
