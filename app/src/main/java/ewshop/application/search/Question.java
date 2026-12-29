package ewshop.application.search;

import static java.util.stream.Collectors.joining;
import static java.util.stream.Collectors.toUnmodifiableSet;

import ewshop.application.search.Match.Fit;
import java.util.Collection;
import java.util.Collections;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.function.Predicate;
import java.util.stream.IntStream;

/** What a player typed, as one phrase and word by word. */
record Question(String phrase, List<Word> words) {
    private static final int FEWEST_LETTERS = 2;
    /** Nobody types more, and somebody could send a book. */
    private static final int MOST_LETTERS = 100;
    private static final int MOST_WORDS = 8;
    /** So few letters never go on in the next word: "ale" is not A Lens. */
    private static final int MOST_LETTERS_WITHIN_A_WORD = 3;
    /** They ask, and do not say for what. */
    private static final Set<String> SMALL_WORDS = Set.copyOf(Words.of(
            "vs versus against how do does i get gives to what is are where the a an of for more can who cant rid my build").each());

    /**
     * @param beginning with the space before it
     * @param meant     the words of the game that it may be with a slip; empty while slips are not forgiven
     */
    record Word(String beginning, Set<String> meant) {

        static Word of(String typed) {
            return new Word(" " + typed, Set.of());
        }

        String typed() {
            return beginning.strip();
        }

        boolean isIn(Words words) {
            return words.text().contains(beginning) || isMeantIn(words);
        }

        boolean isFirstIn(Words words) {
            return words.text().startsWith(beginning) || meant.contains(words.each().getFirst());
        }

        boolean isWholeIn(Words words) {
            return words.text().contains(beginning + " ") || isMeantIn(words);
        }

        private boolean isMeantIn(Words words) {
            return !Collections.disjoint(meant, words.each());
        }

        Word orNearly(Collection<String> knownWords) {
            return new Word(beginning, knownWords.stream().filter(known -> Spelling.isClose(typed(), known)).collect(toUnmodifiableSet()));
        }
    }

    /**
     * Looks for what was typed. Where nothing has it, the small words are left out, and in the end slips are forgiven.
     *
     * @param knownWords of everything that can be found
     */
    static <T> List<T> ask(String typed, Collection<String> knownWords, Function<Question, List<T>> look) {
        Question question = of(typed);
        if (question.phrase.length() < FEWEST_LETTERS) {
            return List.of();
        }
        List<T> found = question.orWithoutSmallWords(look);
        return found.isEmpty() ? askForgivingSlips(typed, knownWords, look) : found;
    }

    static <T> List<T> askForgivingSlips(String typed, Collection<String> knownWords, Function<Question, List<T>> look) {
        return of(typed).forgivingSlips(knownWords).orWithoutSmallWords(look);
    }

    private <T> List<T> orWithoutSmallWords(Function<Question, List<T>> look) {
        List<T> found = look.apply(this);
        Question shorter = withoutSmallWords();
        return found.isEmpty() && !shorter.equals(this) ? look.apply(shorter) : found;
    }

    /** As far as it is read. */
    static String start(String typed) {
        return typed.substring(0, Math.min(typed.length(), MOST_LETTERS));
    }

    static Question of(String typed) {
        return of(Words.of(start(typed)).each().stream().limit(MOST_WORDS).map(Word::of).toList());
    }

    private static Question of(List<Word> words) {
        return new Question(words.stream().map(Word::typed).collect(joining(" ")), words);
    }

    /** "How do I get copper" is a question for copper. */
    private Question withoutSmallWords() {
        List<Word> others = words.stream().filter(word -> !SMALL_WORDS.contains(word.typed())).toList();
        return others.isEmpty() ? this : of(others);
    }

    private Question forgivingSlips(Collection<String> knownWords) {
        return new Question(phrase, words.stream().map(word -> word.orNearly(knownWords)).toList());
    }

    Optional<Match> match(Entry entry) {
        if (words.size() == 1 && entry.isNounOf(phrase)) {
            return Optional.of(Match.of(entry, Fit.WHOLE_NAME));
        }
        if (words.stream().allMatch(word -> word.isIn(entry.name()))) {
            return Optional.of(Match.of(entry, fitOf(entry.name())));
        }
        if (isInside(entry.name())) {
            return Optional.of(Match.of(entry, Fit.INSIDE_NAME));
        }
        List<Word> wanted = words.stream().filter(word -> !word.isIn(entry.about())).toList();
        if (wanted.isEmpty()) {
            return Optional.of(Match.of(entry, Fit.KIND_OR_FACTION));
        }
        String sideBySide = " " + phrase;
        return matchInLine(entry, Fit.SIDE_BY_SIDE_IN_A_LINE, words -> words.text().contains(sideBySide))
                .or(() -> matchInLine(entry, Fit.WORDS_IN_A_LINE, words -> wanted.stream().allMatch(word -> word.isIn(words))));
    }

    /** "Lampoil" is Lamp Oil, and "light house" is Lighthouse. But "hero" is not in the Road: over a space it has to begin with a word. */
    private boolean isInside(Words name) {
        String letters = phrase.replace(" ", "");
        List<String> each = name.each();
        return each.stream().anyMatch(word -> word.contains(letters)) || letters.length() > MOST_LETTERS_WITHIN_A_WORD
                && IntStream.range(0, each.size()).anyMatch(first -> String.join("", each.subList(first, each.size())).startsWith(letters));
    }

    private Fit fitOf(Words name) {
        if (name.each().size() == words.size() && words.stream().allMatch(word -> word.isWholeIn(name))) {
            return Fit.WHOLE_NAME;
        }
        return words.getFirst().isFirstIn(name) ? Fit.START_OF_NAME : Fit.WORDS_IN_NAME;
    }

    private static Optional<Match> matchInLine(Entry entry, Fit fit, Predicate<Words> fits) {
        return entry.lines().stream().filter(line -> fits.test(line.words())).findFirst().map(line -> new Match(entry, fit, Optional.of(line)));
    }
}
