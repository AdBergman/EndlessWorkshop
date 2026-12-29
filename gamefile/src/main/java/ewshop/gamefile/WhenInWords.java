package ewshop.gamefile;

import static java.util.function.Predicate.not;
import static java.util.stream.Collectors.joining;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Conditions as a player says them, behind "only" or "comes": "with 15 to 23 Battles Won, after “Scare”". A sentence that no rule here knows keeps
 * the words of the file: "if Digs is researched".
 */
final class WhenInWords {
    /** For a condition without words. It is said, or the others would seem to be all. */
    static final String UNEXPLAINED = "something the file does not explain";

    private record Rule(Pattern sentence, String phrase) {
        Rule(String sentence, String phrase) {
            this(Pattern.compile("^" + sentence + "$"), phrase);
        }
    }

    private static final String UP_TO = "(?:no|at most|less than|[\\d,]+ to)";

    /** The first that fits says it. */
    private static final List<Rule> RULES = List.of(
            new Rule("you have explored (.+) of the world", "with $1 of the world explored"),
            // An upper limit is for all of them: whoever has a better one does not get it.
            new Rule("you have (%s .+) in one of your Heroes(| for .+)".formatted(UP_TO), "if your best Hero has $1$2"),
            new Rule("you have (%s .+) (?:in one of your Cities|on your City)(| for .+)".formatted(UP_TO), "if your best City has $1$2"),
            new Rule("you have less than (.+) in (\\d+ of your .+)", "if less than $2 have at least $1"),
            new Rule("you have ((?:an?|no|at least|at most|less than|more than|[\\d,]+ to) .+)", "with $1"),
            new Rule("you do not have a ([AEIOU].+?)(?: yet)?", "without an $1"),
            new Rule("you do not have (an? .+?)(?: yet)?", "without $1"),
            new Rule("one of your Heroes has (level \\d+ or more)", "with a Hero of $1"),
            new Rule("(?:your faction|the faction of your empire) has (the affinity of .+)", "with $1"),
            new Rule("(?:your faction|the faction of your empire) does not have (the affinity of .+)", "without $1"),
            new Rule("your empire has (the .+ as a Protectorate|the trait .+)", "with $1"),
            new Rule("your empire does not have (the trait .+)", "without $1"),
            new Rule("your empire does not play (the .+)", "if you do not play $1"),
            new Rule("(?:the Era of your empire is at least|your empire is in Era) (\\d+)(?: or later)?", "from Era $1 on"),
            new Rule("you chose (“.+)", "after $1"),
            new Rule("(.+)", "if $1"));

    /** Several with the same beginning are one: "with a Hero and at least 5 Titanium". */
    private static final Pattern BEGINNING = Pattern.compile("(with |without |if )(.+)");
    /** "Conscription is not researched and Conscription is not locked by a later Era" says the name twice. */
    private static final Pattern IS_NOT = Pattern.compile("(.+? is )(not .+|researched)");

    private static final Pattern NOT_YET = Pattern.compile("you do not have at least ([\\d,]+ .+) yet");
    private static final Pattern NONE = Pattern.compile("^you have (at most 0|less than 1) ");
    private static final Pattern TIDEFALLS = Pattern.compile(" Tidefalls? ha(s|ve) come( yet)?");
    private static final List<String> ORDINALS = List.of("first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth");

    /** The file has "2 District with Laboratory" for what the window of the game calls "2 Laboratories". */
    private static final Pattern COUNTED = Pattern.compile(
            "\\b(no|[\\d,]+)(?! to \\d) (number of |(?:District|(?:Population )?Unit|Improvement|Ruins) with )?(.+)$");
    private static final Pattern THOUSANDS = Pattern.compile("\\b(\\d{1,3})(\\d{3})\\b");
    /** Of several councilors it is said behind the last one. */
    private static final Pattern IN_ANY_SEAT_AGAIN = Pattern.compile(", in any seat(?=.*, in any seat$)");
    private static final String AFFINITY = " the affinity of the ";

    private WhenInWords() {}

    /** All of these hold. Empty where there are none. */
    static Optional<String> allOf(List<String> sentences) {
        if (!sentences.contains(UNEXPLAINED)) {
            return inPhrases(sentences);
        }
        return inPhrases(sentences.stream().filter(not(UNEXPLAINED::equals)).toList()).map(phrases -> phrases + ", and " + UNEXPLAINED)
                .or(() -> Optional.of("if something holds that the file does not explain"));
    }

    static boolean leavesSomethingOut(String phrases) {
        return phrases.endsWith("the file does not explain");
    }

    private static Optional<String> inPhrases(List<String> sentences) {
        var phrases = new LinkedHashMap<String, List<String>>();
        inOneRange(sentences).stream().map(WhenInWords::phrase).distinct().forEach(phrase -> {
            Matcher found = BEGINNING.matcher(phrase);
            phrases.computeIfAbsent(found.matches() ? found.group(1) : phrase, _ -> new ArrayList<>()).add(found.matches() ? found.group(2) : "");
        });
        phrases.computeIfPresent("if ", (_, all) -> withoutTheNameAgain(all));
        return phrases.isEmpty() ? Optional.empty() : Optional.of(phrases.entrySet().stream()
                .map(some -> some.getKey() + IN_ANY_SEAT_AGAIN.matcher(String.join(" and ", some.getValue())).replaceAll("")).collect(joining(", ")));
    }

    /** One of these is enough. Those that only differ in the faction are one. */
    static List<String> anyOf(List<String> phrases) {
        String first = phrases.isEmpty() ? "" : phrases.getFirst();
        String same = first.substring(0, first.contains(AFFINITY) ? first.lastIndexOf(AFFINITY) + AFFINITY.length() : 0);
        if (phrases.size() < 2 || same.isEmpty() || !phrases.stream().allMatch(phrase -> phrase.startsWith(same))) {
            return phrases;
        }
        List<String> factions = phrases.stream().map(phrase -> phrase.substring(same.length())).toList();
        return List.of(same + String.join(", ", factions.subList(0, factions.size() - 1)) + " or " + factions.getLast());
    }

    private static List<String> inOneRange(List<String> sentences) {
        var all = new LinkedHashMap<String, String>();
        sentences.stream().distinct().forEach(one -> all.merge(rangeOf(one).map(Range::what).orElse(one), one, WhenInWords::between));
        return List.copyOf(all.values());
    }

    private static Optional<Range> rangeOf(String sentence) {
        return Range.in(NOT_YET.matcher(sentence).replaceFirst("you have less than $1"));
    }

    /** "At least 15" and "less than 24" are "15 to 23". Of two lower limits the higher one says all. */
    private static String between(String one, String other) {
        Range here = rangeOf(one).orElseThrow();
        Range there = rangeOf(other).orElseThrow();
        if (here.isWithin(there) || there.isWithin(here)) {
            return here.isWithin(there) ? one : other;
        }
        Range low = here.from() > there.from() ? here : there;
        Range high = low == here ? there : here;
        // 9.5% of the world is less than 10%, and not in "5% to 9%".
        String numbers = high.after().startsWith("%") ? low.words() + "% and " + high.words() : low.from() + " to " + high.to();
        return low.before() + numbers + high.after();
    }

    private static String phrase(String sentence) {
        Optional<Range> tidefalls = Range.in(sentence).filter(range -> TIDEFALLS.matcher(range.after()).matches());
        if (tidefalls.isPresent()) {
            return tidefalls(tidefalls.get());
        }
        String words = counted(NONE.matcher(sentence).replaceFirst("you have no ")).replace(" or you chose ", " or ");
        String phrase = RULES.stream().map(rule -> rule.sentence.matcher(words).replaceFirst(rule.phrase)).filter(not(words::equals))
                .findFirst().orElseThrow();
        return THOUSANDS.matcher(phrase).replaceAll("$1,$2");
    }

    private static String tidefalls(Range range) {
        if (range.from() <= 0) {
            return "before the %s Tidefall".formatted(ORDINALS.get(range.to()));
        }
        String last = ORDINALS.get(range.from() - 1);
        return range.to() == Integer.MAX_VALUE ? "after the %s Tidefall".formatted(last)
                : "between the %s and the %s Tidefall".formatted(last, ORDINALS.get(range.to()));
    }

    private static String counted(String sentence) {
        Matcher found = COUNTED.matcher(sentence);
        if (!sentence.startsWith("you have ") || !found.find()) {
            return sentence;
        }
        String thing = found.group(3);
        if (List.of("no", "1").contains(found.group(1))) {
            thing = thing.matches(".* (of|in|on|with) .*") ? thing : thing.replaceFirst("ies$", "y").replaceFirst("(?<![su])s$", "");
        } else if (found.group(2) != null && !thing.matches(".*(s|Population)")) {
            thing = CountedNames.plural(thing);
        }
        return sentence.substring(0, found.end(1)) + " " + thing;
    }

    private static List<String> withoutTheNameAgain(List<String> all) {
        var byName = new LinkedHashMap<String, String>();
        for (String one : all) {
            Matcher isNot = IS_NOT.matcher(one);
            byName.merge(isNot.matches() ? isNot.group(1) : one, isNot.matches() ? isNot.group(2) : "", (before, more) ->
                    before.startsWith("not the ") && more.startsWith("not the ") ? before + " or " + more.substring("not ".length())
                            : before + " and " + more);
        }
        return byName.entrySet().stream().map(one -> one.getKey() + one.getValue()).toList();
    }
}
