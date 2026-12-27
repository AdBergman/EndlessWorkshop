package ewshop.core.search;

import ewshop.core.search.Match.Fit;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.function.Predicate;
import java.util.stream.Stream;

/** What a player typed, as one phrase and word by word. */
record Question(String phrase, List<Word> words) {
    /** Nobody types more, and somebody could send a book. */
    private static final int MOST_WORDS = 10;

    /** @param beginnings each with the space before it. More than one when slips are forgiven */
    record Word(List<String> beginnings) {

        boolean isIn(String words) {
            return beginnings.stream().anyMatch(words::contains);
        }

        boolean isFirstIn(String words) {
            return beginnings.stream().anyMatch(words::startsWith);
        }

        boolean isWholeIn(String words) {
            return beginnings.stream().anyMatch(beginning -> words.contains(beginning + " "));
        }

        Word orNearly(Collection<String> knownWords) {
            Stream<String> close = knownWords.stream().filter(known -> Spelling.isClose(beginnings.getFirst().strip(), known));
            return new Word(Stream.concat(beginnings.stream(), close.map(known -> " " + known)).toList());
        }
    }

    static Question of(String typed) {
        String words = Words.of(typed);
        return new Question(words.strip(), Words.each(words).stream().limit(MOST_WORDS).map(word -> new Word(List.of(" " + word))).toList());
    }

    Question forgivingSlips(Collection<String> knownWords) {
        return new Question(phrase, words.stream().map(word -> word.orNearly(knownWords)).toList());
    }

    Optional<Match> match(Entry entry) {
        if (words.stream().allMatch(word -> word.isIn(entry.name()))) {
            return Optional.of(Match.of(entry, fitOf(entry.name())));
        }
        if (withoutSpaces(entry.name()).contains(withoutSpaces(phrase))) {
            return Optional.of(Match.of(entry, Fit.INSIDE_NAME));
        }
        List<Word> wanted = words.stream().filter(word -> !word.isIn(entry.about())).toList();
        if (wanted.isEmpty()) {
            return Optional.of(Match.of(entry, Fit.KIND_OR_FACTION));
        }
        String sideBySide = " " + phrase;
        return matchInLine(entry, Fit.SIDE_BY_SIDE_IN_A_LINE, words -> words.contains(sideBySide))
                .or(() -> matchInLine(entry, Fit.WORDS_IN_A_LINE, words -> wanted.stream().allMatch(word -> word.isIn(words))));
    }

    /** "Lampoil" is Lamp Oil, and "light house" is Lighthouse. */
    private static String withoutSpaces(String words) {
        return words.replace(" ", "");
    }

    private Fit fitOf(String name) {
        if (Words.each(name).size() == words.size() && words.stream().allMatch(word -> word.isWholeIn(name))) {
            return Fit.WHOLE_NAME;
        }
        return words.getFirst().isFirstIn(name) ? Fit.START_OF_NAME : Fit.WORDS_IN_NAME;
    }

    private static Optional<Match> matchInLine(Entry entry, Fit fit, Predicate<String> fits) {
        return entry.lines().stream().filter(line -> fits.test(line.words())).findFirst().map(line -> new Match(entry, fit, Optional.of(line)));
    }
}
