package ewshop.gamefile;

import static java.util.Comparator.comparingInt;

import ewshop.domain.Ref;
import ewshop.domain.quest.Place;
import ewshop.domain.quest.Stop;
import ewshop.gamefile.QuestFlows.Quest;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** Walks through a story: which roads it has, where they part and meet, and where each quest stands on them. */
final class QuestRoads {
    /** @param canBeSkipped the story can also pass it by, and no answer decides that */
    record Node(Quest quest, boolean canBeSkipped, List<Road> roads) {

        Stream<Node> all() {
            return Stream.concat(Stream.of(this), roads.stream().flatMap(road -> road.nodes.stream()).flatMap(Node::all));
        }
    }

    /**
     * @param after the words of the answers that lead onto it
     * @param nodes empty where it leads at once to where the roads meet, or to the end of the story
     */
    record Road(List<String> after, List<Node> nodes) {}

    record AfterFailing(Quest quest, List<Node> nodes) {}

    record Tale(Ref faction, List<Node> nodes, List<AfterFailing> afterFailing) {}

    private final QuestFlows quests;
    private final Map<Quest, Place> places = new HashMap<>();

    QuestRoads(QuestFlows quests) {
        this.quests = quests;
    }

    Tale tale(Ref faction, Quest first) {
        List<Node> nodes = road(first, null, Set.of(), Set.of());
        walk(faction, nodes, List.of(), List.of(), false);
        var known = new LinkedHashSet<>(nodes.stream().flatMap(Node::all).map(Node::quest).toList());
        var afterFailing = new ArrayList<AfterFailing>();
        for (var open = new ArrayList<>(known); !open.isEmpty();) {
            Quest failed = open.removeFirst();
            for (Quest then : quests.afterFailing(failed)) {
                List<Node> road = road(then, null, known, Set.of());
                if (!road.isEmpty()) {
                    walk(faction, road, List.of(failed), List.of(), true);
                    List<Quest> found = road.stream().flatMap(Node::all).map(Node::quest).toList();
                    known.addAll(found);
                    open.addAll(found);
                    afterFailing.add(new AfterFailing(failed, road));
                }
            }
        }
        return new Tale(faction, nodes, afterFailing);
    }

    /**
     * @param end   where the road meets the others again
     * @param known quests that stand on another road already
     * @param way   that leads here; a story can also go back to a quest on it
     */
    private List<Node> road(Quest first, @Nullable Quest end, Set<Quest> known, Set<Quest> way) {
        var nodes = new ArrayList<Node>();
        var walked = new HashSet<>(way);
        Quest quest = first;
        while (quest != null && !quest.equals(end) && !known.contains(quest)) {
            walked.add(quest);
            List<Quest> next = next(quest, walked);
            List<Integer> ends = quests.answersThatEnd(quest);
            if (next.size() < 2 && (next.isEmpty() || ends.isEmpty())) {
                nodes.add(new Node(quest, false, List.of()));
                quest = next.isEmpty() ? null : next.getFirst();
                continue;
            }
            Quest meeting = surely(quest, walked).stream().findFirst().orElse(null);
            if (meeting != null && !isAsking(quest)) {
                nodes.add(new Node(quest, false, List.of()));
                next.stream().flatMap(other -> road(other, meeting, known, walked).stream())
                        .map(node -> new Node(node.quest, true, node.roads)).forEach(nodes::add);
            } else {
                Quest parting = quest;
                Stream<Road> goOn = next.stream().map(other -> new Road(answersTo(parting, other), road(other, meeting, known, walked)));
                Stream<Road> stop = ends.isEmpty() ? Stream.empty() : Stream.of(new Road(words(parting, ends.stream()), List.of()));
                nodes.add(new Node(quest, false, inTheOrderOfTheAnswers(quest, Stream.concat(goOn, stop))));
            }
            quest = meeting;
        }
        return nodes;
    }

    private List<Quest> next(Quest quest, Set<Quest> way) {
        return quests.after(quest).stream().filter(next -> !way.contains(next)).toList();
    }

    private static boolean isAsking(Quest quest) {
        return quest.flow().choices().size() > 1;
    }

    /** What every road from here leads through, in its order. Nothing, if one of them ends before. */
    private List<Quest> surely(Quest quest, Set<Quest> way) {
        List<Quest> next = next(quest, way);
        if (quests.canEnd(quest) || next.isEmpty()) {
            return List.of();
        }
        List<List<Quest>> roads = next.stream().map(first -> {
            var walked = new HashSet<>(way);
            walked.add(first);
            return Stream.concat(Stream.of(first), surely(first, walked).stream()).toList();
        }).toList();
        return roads.getFirst().stream().filter(one -> roads.stream().allMatch(road -> road.contains(one))).toList();
    }

    private List<Road> inTheOrderOfTheAnswers(Quest quest, Stream<Road> roads) {
        List<String> answers = words(quest, quest.answers());
        return roads.sorted(comparingInt(road -> road.after.stream().mapToInt(answers::indexOf).min().orElse(answers.size()))).toList();
    }

    private List<String> answersTo(Quest quest, Quest next) {
        return words(quest, quest.answers().filter(answer -> quests.after(quest, answer).anyMatch(next::equals)));
    }

    private List<String> words(Quest quest, Stream<Integer> answers) {
        return answers.flatMap(answer -> quests.words(quest.path(), answer).stream()).toList();
    }

    /**
     * Counts the steps of each chapter. Where roads of different length meet, the longest one counts.
     *
     * @param before the quests that lead to the first of these
     * @return the quests at the end of these
     */
    private List<Quest> walk(Ref faction, List<Node> nodes, List<Quest> before, List<String> after, boolean afterFailure) {
        List<Quest> last = before;
        for (Node node : nodes) {
            Quest quest = node.quest;
            int step = 1 + last.stream().filter(one -> one.chapter().chapter().equals(quest.chapter().chapter()))
                    .mapToInt(one -> places.get(one).step()).max().orElse(0);
            places.put(quest, new Place(faction, quest.chapter().number(), step, after, afterFailure));
            last = node.roads.isEmpty() ? List.of(quest) : node.roads.stream().flatMap(road -> road.nodes.isEmpty() ? Stream.of(quest)
                    : walk(faction, road.nodes, List.of(quest), road.after, afterFailure).stream()).toList();
        }
        return last;
    }

    /** The quest where all answers lead in the end. */
    Optional<Quest> meetingPoint(Quest quest) {
        return isAsking(quest) ? surely(quest, Set.of(quest)).stream().findFirst() : Optional.empty();
    }

    Optional<Place> placeOf(Quest quest) {
        return Optional.ofNullable(places.get(quest));
    }

    /** Some old copies lead to quests without a name, which have no page. */
    Optional<Stop> stop(String path) {
        return quests.find(path).map(this::stop);
    }

    Stop stop(Quest quest) {
        return new Stop(quest.ref(), placeOf(quest));
    }
}
