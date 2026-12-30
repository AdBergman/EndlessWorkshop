package ewshop.gamefile;

import static java.util.Comparator.comparing;
import static java.util.stream.Collectors.joining;
import static java.util.stream.Collectors.toCollection;

import ewshop.gamefile.Conditions.Condition;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.regex.MatchResult;
import java.util.regex.Pattern;
import java.util.stream.Stream;

/** What the Territory is like that the game marks for a task, in few words: they stand behind "The Territory is". */
final class TerritoryWords {
    private static final Pattern MARKED = Pattern.compile("(?i)\\bmarked (<a=\\w+>)?territory\\b");
    /** How the export calls it. Where it says whose Territory it is, that is the first thing to know. */
    private static final Pattern TERRITORY =
            Pattern.compile("^the territory (?:the quest picks|(of the minor faction that gives the quest|of the natural wonder the quest picks)) ");
    private static final Pattern WONDER = Pattern.compile("^the natural wonder the quest picks is (.+)");
    private static final Pattern OWNER = Pattern.compile("^(unclaimed|yours)\\b");
    private static final String NOTE_OF_THE_GAME = "marked earlier";
    /** The game sees to it by itself. */
    private static final String ROOM = "has room for ";
    /** What the patterns here look for. Without them no task says anything of its Territory. */
    static final List<String> SENTENCES = List.of("the territory the quest picks ", "the territory of the minor faction that gives the quest ",
            "the territory of the natural wonder the quest picks ", "the natural wonder the quest picks is ", NOTE_OF_THE_GAME);

    private TerritoryWords() {}

    /**
     * @param objective of the task
     * @param versions  what each version of the task asks of the map; any one is enough
     * @return empty if the task is about no such Territory, or if only a note of the game to itself says which one it is
     */
    static Optional<String> of(String objective, List<List<Condition>> versions) {
        List<Set<String>> all = versions.stream().map(TerritoryWords::clauses).distinct().toList();
        if (!MARKED.matcher(objective).find() || all.stream().anyMatch(Set::isEmpty) || all.toString().contains(NOTE_OF_THE_GAME)) {
            return Optional.empty();
        }
        // One that asks for the same as another and for more says nothing.
        return Optional.of(all.stream().filter(one -> all.stream().noneMatch(other -> other != one && one.containsAll(other)))
                .map(one -> String.join(", ", one)).collect(joining("; or ")));
    }

    /** In the order to print them, which makes no difference between two versions. */
    private static Set<String> clauses(List<Condition> conditions) {
        String wonder = conditions.stream().flatMap(condition -> WONDER.matcher(condition.plain()).results()).findFirst()
                .map(found -> "of " + found.group(1)).orElse("of a Natural Wonder");
        List<MatchResult> found = conditions.stream().flatMap(condition -> TERRITORY.matcher(condition.plain()).results()).toList();
        Stream<String> whose = found.stream().filter(one -> one.group(1) != null)
                .map(one -> "that " + one.group(1).replace("of the natural wonder the quest picks", wonder)).distinct();
        Stream<String> like = conditions.stream().filter(condition -> TERRITORY.matcher(condition.plain()).find())
                .flatMap(condition -> Stream.of(TERRITORY.matcher(condition.plain()).replaceFirst("").split(" and ")))
                .filter(clause -> !clause.contains(ROOM)).map(TerritoryWords::shorter)
                .sorted(comparing(clause -> !OWNER.matcher(clause).find()));
        return Stream.concat(whose, like).collect(toCollection(LinkedHashSet::new));
    }

    /** "is unclaimed" is "unclaimed", "it has a river" is "with a river". */
    private static String shorter(String clause) {
        return clause.replaceFirst("^is in the biome ", "in the ").replaceFirst("^can be reached ", "reachable ").replaceFirst("^(it )?has ", "with ")
                .replaceFirst("^part of it is ", "partly ").replaceFirst("^(at least \\d+%) of it is ", "$1 ").replaceFirst("^is ", "");
    }
}
