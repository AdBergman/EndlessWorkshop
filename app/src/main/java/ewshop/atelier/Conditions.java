package ewshop.atelier;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;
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
    /** The same for a trait. */
    private static final String NAMELESS_TRAIT = "a trait the game does not name";

    /** What the game chooses by itself, and does not show beforehand. */
    private static final Pattern A_PICK = Pattern.compile("the (quest picks|event picked)");

    private static final Pattern OF_YOURS = Pattern.compile("\\bthe (\\w+) of yours the quest picks");

    private static final Pattern A_TASK = Pattern.compile("\"(Have |Do not have )(.*)\" is (done already|not done yet)");
    private static final String AT_LEAST = "at least ";
    private static final Pattern LESS = Pattern.compile("\\b(less than|at most)\\b", Pattern.CASE_INSENSITIVE);

    /** Everybody is without such a thing, so that this always holds. */
    private static final String WITHOUT_USE = "which nothing in the game gives";
    /** Whoever reads this plays himself, and nobody has that many Cities. */
    private static final Set<String> ALWAYS_SO = Set.of("your empire is not played by the AI",
            "the empire the quest picks is not played by the AI", "you have less than 120 cities");

    /** The moment of an event is about an empire, and it always has to be the player's own. */
    private static final Set<String> ABOUT_THE_READER = Set.of("the empire is your empire", "the owner is your empire");

    /** What the rules here look for. */
    private static final List<String> SENTENCES = Stream.of(List.of(ONLY_IF, MARK, NAMELESS_TRAIT, "the quest picks", "the event picked", "\"Have ",
            "\"Do not have ", "\" is done already", "\" is not done yet", "less than", "at most", WITHOUT_USE), ALWAYS_SO, ABOUT_THE_READER)
            .flatMap(Collection::stream).toList();

    /**
     * @param plain      without a beginning, such as "you have a Hero"
     * @param absent     it must not hold
     * @param records    that it names
     * @param factions   that begin with the trait that it asks for
     * @param closedTo   factions for which it never holds, such as those that can never have the technology that it is about
     * @param notChecked the data states it, and the game never looks at it
     */
    record Condition(String type, String plain, Boolean absent, List<String> records, @Nullable List<String> factions,
                     @Nullable List<String> closedTo, @Nullable Boolean notChecked) {

        static final String AFFINITY = "empireAffinity";
        /** The file has no such type: {@link EarlierSteps} makes it from a mark. */
        static final String EARLIER_STEP = "earlierStep";

        /** In a quest, also by a trait that a faction begins with. The same is asked of others: "the faction of the empire the quest picks". */
        boolean asksWhomThePlayerPlays() {
            return (type.equals(AFFINITY) || type.equals("empireFaction") || factions != null) && plain.contains("your empire")
                    && !Boolean.TRUE.equals(notChecked);
        }

        /** What the player or a people has, though it stands among the conditions for a place. */
        boolean countsWhatSomebodyHas() {
            return type.equals("count") && plain.matches("(you have|none of your|the [A-Z]\\w+ has) .*");
        }

        /** The keys of the factions, if the condition is about nothing else. */
        List<String> whomHePlays() {
            return type.equals("faction") ? records : type.equals("tag") && factions != null ? factions : List.of();
        }

        List<String> forWhomItNeverHolds() {
            return closedTo == null ? List.of() : closedTo;
        }

        /** The file names a condition by a task: "Have at most 2 Works in Empire" is done already. Whoever reads it wants to know what to have. */
        String inPlainWords() {
            Matcher task = A_TASK.matcher(plain);
            if (!task.matches()) {
                return withChosenThings(plain.replace(" " + MARK, ""));
            }
            String what = task.group(2).replaceFirst(" in Empire$", "").replaceFirst("\\bNumber of ", "").replaceFirst("^(?=\\d)", AT_LEAST);
            if (task.group(3).equals("done already")) {
                return (task.group(1).equals("Have ") ? "you have " : "you do not have ") + what;
            }
            // What has to hold for some turns can be there, and is not done all the same.
            return what.startsWith(AT_LEAST) && !what.matches(".* for \\d+ turns?") ? "you have less than " + what.substring(AT_LEAST.length())
                    : "you do not have " + what + " yet";
        }

        boolean isAboutTheReader() {
            return ABOUT_THE_READER.contains(plain);
        }

        /** What the player did himself, in this story. */
        boolean isAMarkOfAnEmpire() {
            return isAMark() && plain.matches("(your|the) empire .*") && !records.isEmpty();
        }

        String mark() {
            return records.getFirst();
        }

        /** For the moment that a quest or an event waits for. */
        String plainOrUnexplained() {
            return isAMark() ? WhenInWords.UNEXPLAINED : plain;
        }

        Condition aboutAnEarlierStep(String words) {
            return new Condition(EARLIER_STEP, words, absent, records, factions, closedTo, notChecked);
        }

        Condition saying(String words) {
            return new Condition(type, words, absent, records, factions, closedTo, notChecked);
        }

        boolean isAMark() {
            return plain.contains(MARK);
        }

        /** Who has more than that does not get it. */
        boolean isALimitAbove() {
            return absent || LESS.matcher(plain).find();
        }

        /** "The settlement the event picked is at most 9 tiles from the territory the event picked" names nothing that a player could look for. */
        boolean isBetweenTwoPicks() {
            return A_PICK.matcher(plain).results().count() > 1;
        }
    }

    /** These sentences are Atelier's. If it says one in other words, many conditions are read wrongly, and nothing else would tell. */
    static void reportLostSentences(Export export) {
        SENTENCES.stream().filter(sentence -> !export.says(sentence)).forEach(sentence -> export.bad().report(
                "The game data file says nowhere in a quest or an event: " + sentence.strip() + ". Has Atelier other words for it?"));
    }

    Conditions flatMap(Function<Condition, Stream<Condition>> change) {
        return new Conditions(plain, never, conditions.stream().flatMap(change).toList());
    }

    /** "The city of yours the quest picks" is "your city chosen by the quest". */
    static String withChosenThings(String words) {
        return OF_YOURS.matcher(words).replaceAll("your $1 the quest picks").replace("the quest picks", "chosen by the quest");
    }

    /** What only comes in the tutorial never comes in a game, and the site is about the game. */
    static boolean isNever(@Nullable Conditions conditions) {
        return conditions != null && (Boolean.TRUE.equals(conditions.never)
                || conditions.conditions.stream().anyMatch(condition -> condition.type.equals(IN_THE_TUTORIAL) && !condition.absent));
    }

    /** Those that count: without the word that this is no tutorial, without what the game never looks at and without what always holds. */
    static List<Condition> of(@Nullable Conditions conditions) {
        return conditions == null ? List.of() : conditions.conditions.stream()
                .filter(condition -> !condition.type.equals(IN_THE_TUTORIAL) && !Boolean.TRUE.equals(condition.notChecked))
                .filter(condition -> !ALWAYS_SO.contains(condition.plain))
                .filter(condition -> !condition.absent || !condition.plain.endsWith(WITHOUT_USE)).toList();
    }

    /** Those that a player understands in one sentence, without a beginning. Empty where the game gives none of them a name. */
    static Optional<String> words(List<Condition> all) {
        List<String> known = all.stream().filter(condition -> !condition.isAMark()).map(Condition::plain).toList();
        return known.isEmpty() ? Optional.empty() : Optional.of(String.join(" and ", known));
    }

    /** A sentence without its beginning. Empty where it is about something without a name: it would say nothing. */
    static Optional<String> words(@Nullable String plain) {
        return Optional.ofNullable(plain).map(words -> words.startsWith(ONLY_IF) ? words.substring(ONLY_IF.length()) : words)
                .filter(words -> !words.contains(NAMELESS_TRAIT));
    }
}
