package ewshop.atelier;

import static java.util.stream.Collectors.toCollection;

import ewshop.atelier.QuestFlow.Choice;
import ewshop.core.Ref;
import java.util.ArrayDeque;
import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.TreeMap;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/** The quests of the file, and how one leads to the next. */
final class QuestFlows {
    private static final Logger LOG = LoggerFactory.getLogger(QuestFlows.class);
    /** How the places of the links end, and what is lost without them. */
    private static final Map<String, String> PLACES = Map.of(
            ".next", "quest that leads to another one",
            ".fail", "quest that somebody gets who fails",
            ".trigger", "event that brings a quest",
            "].key", "record behind what a quest brings",
            ".formula", "rule behind an amount in a quest",
            ".record", "record behind what a task costs",
            ".records[0]", "record behind a word of a task");

    /**
     * @param reachable a player can get it. The file also has old copies, and pages of the journal that no quest leads to
     * @param links     the records behind the keys in the flow, by place
     */
    record Quest(String path, Ref ref, boolean reachable, QuestFlow flow, Map<String, String> links) {

        QuestFlow.Chapter chapter() {
            return Optional.ofNullable(flow.chapter()).orElseThrow(() -> new IllegalStateException("does not say its chapter: " + path));
        }

        Stream<Integer> answers() {
            return IntStream.range(0, flow.choices().size()).boxed();
        }

        /** The numbers of the versions that can come after an answer. */
        List<Integer> versions(int answer) {
            return flow.choices().get(answer).versions();
        }

        /** The path of what comes after this version of an answer; null when the story ends. An event can bring it, too. */
        @Nullable String next(int answer, int version) {
            String next = links.get("$.choices[%d].steps[%d].next".formatted(answer, version));
            if (next != null) {
                return next;
            }
            List<String> opened = opened(answer).map(Opened::quest).distinct().toList();
            if (opened.size() > 1) {
                throw new IllegalStateException("leads to several quests at once: " + opened);
            }
            return opened.isEmpty() ? null : opened.getFirst();
        }

        @Nullable String fail(int answer, int version) {
            return flow.choices().get(answer).steps().get(version).canFail()
                    ? links.get("$.choices[%d].steps[%d].fail".formatted(answer, version)) : null;
        }

        /** Of how many things it gives one, if this is among them. */
        Optional<Integer> oneOf(String key) {
            return flow.choices().stream().flatMap(choice -> choice.steps().stream())
                    .flatMap(step -> Stream.of(step.rewards(), step.conditionalRewards(), step.hiddenRewards())).flatMap(List::stream)
                    .filter(effect -> Boolean.TRUE.equals(effect.oneOf())).map(effect -> effect.records().stream().map(Effect.Named::key).toList())
                    .filter(keys -> keys.contains(key)).map(List::size).findFirst();
        }

        /** The flow is large, and there is only one with this path. */
        @Override
        public boolean equals(Object other) {
            return other instanceof Quest quest && quest.path.equals(path);
        }

        @Override
        public int hashCode() {
            return path.hashCode();
        }

        /** What an event brings after this answer. */
        Stream<Opened> opened(int answer) {
            List<QuestFlow.Opened> opened = flow.choices().get(answer).opens();
            return IntStream.range(0, opened.size()).boxed().flatMap(index -> {
                String place = "$.choices[%d].opens[%d]".formatted(answer, index);
                return IntStream.range(0, opened.get(index).quests().size())
                        .mapToObj(quest -> new Opened(links.get(place + ".trigger"), links.get(place + ".quests[" + quest + "]")));
            });
        }
    }

    /** Both are paths. */
    record Opened(String event, String quest) {}

    /**
     * @param onlyAfterFailure nobody gets it who never failed
     * @param pool             the kind of quest, for the game
     */
    private record Starting(@Nullable Boolean onlyAfterFailure, @Nullable String pool) {}

    private final Map<String, Quest> all = new TreeMap<>();
    private final Map<String, Starting> starting;
    private final SpokenTexts texts;

    QuestFlows(Export export, Catalogue catalogue, SpokenTexts texts) {
        this.texts = texts;
        starting = export.field("questStartReasons", Starting.class);
        Map<String, Map<String, String>> links = export.links("questFlow");
        Map<String, QuestFlow> flows = export.field("questFlow", QuestFlow.class);
        flows.forEach((path, flow) -> catalogue.at(path).ifPresent(ref ->
                all.put(path, new Quest(path, ref, catalogue.listedAt(path).isPresent(), flow, links.getOrDefault(path, Map.of())))));
        LOG.info("{} quests have no name in the game data file, so they have no page", flows.size() - all.size());
        export.bad().reportIfNone("quest that only comes after a failure", reachable().filter(quest -> comesOnlyAfterAFailure(quest.path)));
        export.bad().reportIfNone("answer to a quest",
                all().flatMap(quest -> quest.flow.choices().stream()).filter(choice -> words(choice).isPresent()));
        PLACES.forEach((place, what) -> export.bad().reportIfNone(what,
                all().flatMap(quest -> quest.links.keySet().stream()).filter(link -> link.endsWith(place))));
    }

    /** By their paths. */
    Stream<Quest> all() {
        return all.values().stream();
    }

    Stream<Quest> reachable() {
        return all().filter(Quest::reachable);
    }

    Optional<Quest> find(@Nullable String path) {
        return Optional.ofNullable(path).map(all::get);
    }

    /** The words on the button of an answer. A quest that asks nothing has one answer without a button. */
    Optional<String> words(@Nullable String quest, int answer) {
        return find(quest).flatMap(found -> words(found.flow.choices().get(answer)));
    }

    /** @param answer its name from inside the game */
    Optional<String> words(@Nullable String quest, String answer) {
        return choices(quest).stream().filter(choice -> answer.equals(choice.choice())).findFirst().flatMap(this::words);
    }

    /** It does not matter what the player answers. */
    boolean areAllAnswers(@Nullable String quest, Collection<String> answers) {
        return choices(quest).stream().allMatch(choice -> answers.contains(choice.choice()));
    }

    private List<Choice> choices(@Nullable String quest) {
        return find(quest).map(found -> found.flow.choices()).orElse(List.of());
    }

    /** Where an answer has several buttons, the others are for cases that never come. */
    private Optional<String> words(Choice choice) {
        return choice.buttons().stream().findFirst().map(QuestFlow.Button::key).flatMap(texts::plain);
    }

    boolean comesOnlyAfterAFailure(String quest) {
        return starting.containsKey(quest) && Boolean.TRUE.equals(starting.get(quest).onlyAfterFailure);
    }

    Optional<String> pool(String quest) {
        return Optional.ofNullable(starting.get(quest)).map(Starting::pool);
    }

    /** Where this answer leads, with every version that can come. */
    Stream<Quest> after(Quest quest, int answer) {
        return quest.versions(answer).stream().flatMap(version -> find(quest.next(answer, version)).stream()).distinct();
    }

    /** The answers after which the story is over, whatever the task was. */
    List<Integer> answersThatEnd(Quest quest) {
        return quest.answers().filter(answer -> after(quest, answer).findAny().isEmpty()).toList();
    }

    Set<Quest> after(Quest quest) {
        return quest.answers().flatMap(answer -> after(quest, answer)).collect(toCollection(LinkedHashSet::new));
    }

    /** Where those come who fail. */
    Set<Quest> afterFailing(Quest quest) {
        return quest.answers().flatMap(answer -> quest.versions(answer).stream().flatMap(version -> find(quest.fail(answer, version)).stream()))
                .collect(toCollection(LinkedHashSet::new));
    }

    boolean isRightBefore(Quest quest, Quest later) {
        return after(quest).contains(later) || afterFailing(quest).contains(later);
    }

    /** There is a way from the one to the other. A quest does not lead to itself. */
    boolean leadsTo(Quest quest, Quest later) {
        var known = new LinkedHashSet<>(List.of(quest));
        for (var open = new ArrayDeque<>(known); !open.isEmpty();) {
            Quest next = open.remove();
            Stream.concat(after(next).stream(), afterFailing(next).stream()).filter(known::add).forEach(open::add);
        }
        return !quest.equals(later) && known.contains(later);
    }

    /** With one version of its answers, the story ends. */
    boolean canEnd(Quest quest) {
        return quest.answers().anyMatch(answer -> quest.versions(answer).stream()
                .anyMatch(version -> find(quest.next(answer, version)).isEmpty()));
    }
}
