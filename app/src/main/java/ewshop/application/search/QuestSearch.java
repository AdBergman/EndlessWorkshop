package ewshop.application.search;

import static java.util.Comparator.comparing;
import static java.util.stream.Collectors.toMap;
import static java.util.stream.Collectors.toUnmodifiableSet;

import ewshop.application.search.Match.Fit;
import ewshop.application.search.Spot.Part;
import ewshop.domain.Ref;
import ewshop.domain.quest.Event;
import ewshop.domain.quest.EventRow;
import ewshop.domain.quest.Quest;
import ewshop.domain.quest.QuestRow;
import ewshop.domain.quest.Quests;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Predicate;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/** Finds the quest or event that is open in front of a player, by any words that stand in it, and those that give what he looks for. */
public final class QuestSearch {
    public record Hit<T>(T row, Spot spot) {}

    /** @param found how many there are. Only the best of them are here */
    public record Hits<T>(int found, List<Hit<T>> hits) {}

    public record Found(Hits<QuestRow> quests, Hits<EventRow> events) {}

    /**
     * @param spots of the lines of the entry, in the same order
     * @param isFor whether who plays the faction with this key can get it
     */
    private record Subject(Entry entry, List<Spot> spots, Predicate<String> isFor) {
        static Subject of(Ref ref, Optional<Ref> faction, List<Passage> passages, Predicate<String> isFor) {
            String about = ref.name() + faction.map(of -> " " + of.name()).orElse("");
            return new Subject(new Entry(ref, faction, Optional.empty(), Words.of(ref.name()), Words.of(about), Optional.empty(),
                    passages.stream().map(Passage::line).toList()), passages.stream().map(Passage::spot).toList(), isFor);
        }

        Stream<Words> words() {
            return Stream.concat(Stream.of(entry.about()), entry.lines().stream().map(Entry.Line::words));
        }

        Optional<Finding> match(Question question) {
            return question.match(entry).map(match -> new Finding(this, match.fit(), switch (match.fit()) {
                case WHOLE_NAME, START_OF_NAME, WORDS_IN_NAME, INSIDE_NAME -> Spot.of(Part.NAME);
                case KIND_OR_FACTION -> Spot.of(Part.FACTION);
                case SIDE_BY_SIDE_IN_A_LINE, WORDS_IN_A_LINE -> spots.get(entry.lines().indexOf(match.line().orElseThrow()));
                case KEY -> throw new IllegalStateException("A question looks in names and words, never in keys");
            }));
        }
    }

    private record Finding(Subject subject, Fit fit, Spot spot) {}

    private final Map<String, QuestRow> quests;
    private final Map<String, EventRow> events;
    private final List<Subject> subjects;
    private final Set<String> knownWords;

    public QuestSearch(Quests all) {
        List<Quest> reachable = all.quests().stream().filter(Quest::reachable).sorted(inTheOrderOfTheStories()).toList();
        quests = reachable.stream().collect(toMap(quest -> quest.ref().key(), QuestRow::of));
        events = all.events().stream().collect(toMap(event -> event.ref().key(), EventRow::of));
        subjects = Stream.concat(reachable.stream().map(QuestSearch::subject), all.events().stream().map(QuestSearch::subject)).toList();
        knownWords = subjects.stream().flatMap(Subject::words).flatMap(words -> words.each().stream()).collect(toUnmodifiableSet());
    }

    private static Subject subject(Quest quest) {
        Predicate<String> isFor = quest.factions() == null ? _ -> true : keys(quest.factions())::contains;
        return Subject.of(quest.ref(), quest.place().map(place -> place.faction()).or(quest::minorFaction), Passage.of(quest), isFor);
    }

    private static Subject subject(Event event) {
        Set<String> only = keys(event.onlyFor());
        Set<String> not = keys(event.notFor());
        return Subject.of(event.ref(), Optional.empty(), Passage.of(event),
                faction -> (only.isEmpty() || only.contains(faction)) && !not.contains(faction));
    }

    private static Set<String> keys(List<Ref> factions) {
        return factions.stream().map(Ref::key).collect(Collectors.toSet());
    }

    /** What belongs to no story comes after them, by its name. */
    private static Comparator<Quest> inTheOrderOfTheStories() {
        return comparing((Quest quest) -> quest.place().isEmpty())
                .thenComparing(quest -> quest.place().map(place -> place.faction().name()).orElse(""))
                .thenComparing(quest -> quest.place().map(place -> place.chapter()).orElse(0))
                .thenComparing(quest -> quest.place().map(place -> place.step()).orElse(0))
                .thenComparing(quest -> quest.ref().name());
    }

    /**
     * @param faction the key of the one that the player has chosen, or nothing: of equally good hits, those that it can get come first
     * @param most    of the best quests, and as many events
     */
    public Found find(String typed, String faction, int most) {
        List<Finding> found = Question.ask(typed, knownWords, this::matches).stream().sorted(bestFirst(faction)).toList();
        return new Found(hits(found, quests, most), hits(found, events, most));
    }

    private List<Finding> matches(Question question) {
        return subjects.stream().flatMap(subject -> subject.match(question).stream()).toList();
    }

    private static Comparator<Finding> bestFirst(String faction) {
        return comparing((Finding finding) -> finding.spot.in() == Part.NAME ? Part.ANSWER : finding.spot.in())
                .thenComparing(finding -> !faction.isEmpty() && !finding.subject.isFor.test(faction)).thenComparing(Finding::fit);
    }

    private static <T> Hits<T> hits(List<Finding> found, Map<String, T> rows, int most) {
        List<Hit<T>> all = found.stream().flatMap(finding -> Optional.ofNullable(rows.get(finding.subject.entry.ref().key()))
                .map(row -> new Hit<>(row, finding.spot)).stream()).toList();
        return new Hits<>(all.size(), all.stream().limit(most).toList());
    }
}
