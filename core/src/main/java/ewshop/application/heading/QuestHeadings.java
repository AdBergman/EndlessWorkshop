package ewshop.application.heading;

import static java.util.stream.Collectors.counting;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.joining;
import static java.util.stream.Collectors.toMap;
import static java.util.stream.Collectors.toSet;

import ewshop.domain.EffectLine;
import ewshop.domain.Ref;
import ewshop.domain.quest.Event;
import ewshop.domain.quest.Place;
import ewshop.domain.quest.Quest;
import ewshop.domain.quest.Quests;
import ewshop.domain.quest.Task;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Stream;

/**
 * What the pages of quests and events are called. The server writes it into the page that it sends, and the browser takes the same from the
 * answer. No sentence of the story stands here: who searches for a quest wants to know what to answer.
 */
public final class QuestHeadings {
    /** How many quests have this title. The steps of a chapter often share a name. */
    private final Map<String, Long> byFaction;
    private final Map<String, Long> byStep;
    /** By the key of a quest outside of every story, only if several have its title: which one it is of those that follow each other. */
    private final Map<String, Integer> steps;
    /** How many quests ask for the same. "Clear the Fortress." does not tell which one it is. */
    private final Map<String, Long> byDescription;
    private final Map<String, Long> byPlaceAndDescription;

    public QuestHeadings(Quests all) {
        List<Quest> quests = all.quests().stream().filter(Quest::reachable).toList();
        byFaction = quests.stream().collect(groupingBy(QuestHeadings::withItsFaction, counting()));
        byStep = quests.stream().collect(groupingBy(QuestHeadings::withItsStep, counting()));
        steps = quests.stream().filter(quest -> quest.place().isEmpty()).collect(groupingBy(QuestHeadings::withItsFaction)).values().stream()
                .filter(sameTitle -> sameTitle.size() > 1).flatMap(sameTitle -> inTheirOrder(sameTitle).entrySet().stream())
                .collect(toMap(Map.Entry::getKey, Map.Entry::getValue));
        byDescription = quests.stream().collect(groupingBy(QuestHeadings::descriptionOf, counting()));
        byPlaceAndDescription = quests.stream().collect(groupingBy(this::withItsPlace, counting()));
    }

    /** Empty where they do not all follow each other, one by one. */
    private static Map<String, Integer> inTheirOrder(List<Quest> quests) {
        Map<String, Quest> byKey = quests.stream().collect(toMap(quest -> quest.ref().key(), quest -> quest));
        Set<String> later = quests.stream().flatMap(QuestHeadings::next).collect(toSet());
        List<String> now = byKey.keySet().stream().filter(key -> !later.contains(key)).toList();
        var steps = new HashMap<String, Integer>();
        while (now.size() == 1 && !steps.containsKey(now.getFirst())) {
            steps.put(now.getFirst(), steps.size() + 1);
            now = next(byKey.get(now.getFirst())).filter(byKey::containsKey).distinct().toList();
        }
        return steps.size() == quests.size() ? steps : Map.of();
    }

    private static Stream<String> next(Quest quest) {
        return quest.answers().stream().flatMap(answer -> answer.tasks().stream()).flatMap(task -> task.leadsTo().stream()).map(stop -> stop.quest().key());
    }

    public Heading of(Quest quest) {
        String title = titleOf(quest);
        if (byDescription.getOrDefault(descriptionOf(quest), 0L) <= 1) {
            return Heading.of(title, descriptionOf(quest));
        }
        boolean isEnough = byPlaceAndDescription.getOrDefault(withItsPlace(quest), 0L) <= 1;
        return Heading.of(title, isEnough ? withItsPlace(quest) : title.replace(" · ", ", ") + ". " + descriptionOf(quest));
    }

    /** "Necrophage, chapter 6, step 1. Objective: Defeat the marked Army." */
    private String withItsPlace(Quest quest) {
        String title = titleOf(quest);
        return title.substring(title.lastIndexOf(" · ") + " · ".length()) + ". " + descriptionOf(quest);
    }

    private String titleOf(Quest quest) {
        if (steps.containsKey(quest.ref().key())) {
            return withItsFaction(quest) + ", step " + steps.get(quest.ref().key());
        }
        if (byFaction.getOrDefault(withItsFaction(quest), 0L) <= 1) {
            return withItsFaction(quest);
        }
        // A quest that nobody can reach is not among them.
        return byStep.getOrDefault(withItsStep(quest), 0L) <= 1 ? withItsStep(quest) : withItsStep(quest) + roadOf(quest);
    }

    /** "Stirrings · Kin of Sheredyn Quest". */
    private static String withItsFaction(Quest quest) {
        return quest.ref().name() + " · " + kindOf(quest);
    }

    /** "A Bitter Truth · Necrophage, chapter 6, step 1". */
    private static String withItsStep(Quest quest) {
        return quest.place().map(place -> "%s · %s, chapter %d, step %d".formatted(quest.ref().name(), place.faction().name(), place.chapter(), place.step()))
                .orElseGet(() -> withItsFaction(quest));
    }

    /** Several roads can have a step of the same number. */
    private static String roadOf(Quest quest) {
        return quest.place().map(place -> (place.afterFailure() ? ", after a failure" : "")
                + (place.after().isEmpty() ? "" : ", after " + oneOf(place.after()))).orElse("");
    }

    /** The same words as in {@code quests/words.ts}. */
    public static String wordFor(Quest quest) {
        return quest.group().map(group -> switch (group) {
            case AWAKENING -> "Awakening Quest";
            case CURIOSITY, HERO -> "World Quest";
            case TUTORIAL -> "Tutorial";
            case VILLAGE -> "Pacification Quest";
            case STORY, AFTER_FAILURE -> "Quest";
        }).orElse("Quest");
    }

    private static String kindOf(Quest quest) {
        return quest.place().map(Place::faction).or(quest::minorFaction).or(() -> onlyFactionOf(quest)).map(Ref::name).map(faction -> faction + " ").orElse("") + wordFor(quest);
    }

    private static Optional<Ref> onlyFactionOf(Quest quest) {
        return quest.factions() == null || quest.customFaction() || quest.factions().size() != 1 ? Optional.empty() : Optional.of(quest.factions().getFirst());
    }

    private static String descriptionOf(Quest quest) {
        List<String> words = quest.answers().stream().flatMap(answer -> answer.word().stream()).toList();
        if (!words.isEmpty()) {
            return choices(words) + " Objectives, rewards and the next step.";
        }
        List<String> objectives = quest.answers().stream().flatMap(answer -> answer.tasks().stream()).map(Task::objective).filter(Objects::nonNull)
                .map(EffectLine::words).map(QuestHeadings::inOneLine).distinct().toList();
        return switch (objectives.size()) {
            case 0 -> kindOf(quest) + ": objective, reward and the next step.";
            case 1 -> "Objective: " + withAStop(objectives.getFirst()) + " Its reward and the next step.";
            default -> "One of " + objectives.size() + " objectives: " + withAStop(String.join("; ", objectives))
                    + " Their rewards and the next step.";
        };
    }

    /** An event asks for nothing. */
    public Heading of(Event event) {
        List<String> words = event.answers().stream().map(Event.Choice::word).toList();
        return Heading.of(event.ref().name() + " · Event", choices(words) + (words.size() == 1 ? " Its effects." : " The effects of each."));
    }

    /** "Choices: Search or Build." */
    private static String choices(List<String> words) {
        return (words.size() == 1 ? "Choice: " : "Choices: ") + withAStop(oneOf(words));
    }

    private static String oneOf(List<String> words) {
        String last = words.getLast();
        String others = words.stream().limit(words.size() - 1L).collect(joining(", "));
        return Stream.of(others, last).filter(part -> !part.isEmpty()).collect(joining(" or "));
    }

    private static String inOneLine(String words) {
        return words.replaceAll("(?U)\\s+", " ").strip();
    }

    private static String withAStop(String words) {
        return Optional.of(words).filter(text -> ".!?…".indexOf(text.charAt(text.length() - 1)) < 0).map(text -> text + ".").orElse(words);
    }
}
