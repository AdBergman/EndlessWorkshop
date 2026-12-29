package ewshop.domain;

import java.util.List;

/** Several things in one sentence, for every page. */
public final class InWords {
    private static final int FEW = 3;

    private InWords() {}

    /** "one, two and three". */
    public static String inOneSentence(List<String> words, String and) {
        return words.size() < 2 ? String.join("", words)
                : String.join(", ", words.subList(0, words.size() - 1)) + " " + and + " " + words.getLast();
    }

    /** "one, two and 6 more". */
    public static String aFew(List<String> names) {
        return names.size() <= FEW ? inOneSentence(names, "and") : names.get(0) + ", " + names.get(1) + " and " + (names.size() - 2) + " more";
    }

    /** A name can end with a sign of its own: "From the quest A Mortal Life?" */
    public static String withAStop(String sentence) {
        return sentence.matches(".*[.!?…]") ? sentence : sentence + ".";
    }

    public static String turns(int turns) {
        return turns + (turns == 1 ? " turn" : " turns");
    }
}
