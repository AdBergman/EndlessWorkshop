package ewshop.gamefile;

import static java.util.stream.Collectors.joining;
import static java.util.stream.Collectors.toMap;

import ewshop.domain.Piece;
import ewshop.domain.Ref;
import ewshop.domain.quest.Outcome;
import ewshop.domain.quest.Outcome.Sort;
import ewshop.domain.quest.Outcomes;
import ewshop.domain.quest.Stop;
import ewshop.domain.quest.Task;
import ewshop.domain.quest.Task.Price;
import ewshop.domain.quest.Task.What;
import ewshop.gamefile.Conditions.Condition;
import ewshop.gamefile.QuestFlow.Completion;
import ewshop.gamefile.QuestFlow.Parameter;
import ewshop.gamefile.QuestFlow.Sentence;
import ewshop.gamefile.QuestFlow.Version;
import ewshop.gamefile.QuestFlows.Quest;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.regex.Pattern;
import java.util.stream.IntStream;
import java.util.stream.Stream;

/**
 * Reads the tasks behind an answer. The file has a version for every case, up to ten of them, and many differ only in when they come or in a
 * number. The player gets one, so what he can tell apart is a task, and the rest is the same task.
 */
final class TaskReader {
    /** What an empire can do has its words in a record of its own, and the sentences name that one. */
    private static final String ACTIONS_BY_THEIR_WORDS = """
            SELECT value ->> '$.mapper' AS words, path AS action FROM derived_fields
            WHERE field = 'displayText' AND category = 'EmpireActionDefinition' AND value ->> '$.mapper' IS NOT NULL
            """;

    private static final String ACTION = "ActionType";
    /** "Be an Empire": everybody is one, so that the quest goes on by itself. */
    private static final String HOLDS_ALWAYS = "Tag_Empire_Major";
    private static final Set<String> TOLD = Set.of("text", "unfilled");
    private static final String EFFECT = "Effect_";
    private static final String WORLD_HEROES = """
            SELECT to_path AS quest, from_path AS hero FROM edges
            WHERE json_pointer LIKE '/RecruitmentQuest/%' AND proof = 'proven' AND to_path IS NOT NULL
            """;
    /** "Defeat the <b>Guild's Army</b> <a=BattleArmy>Army</a>": the name in the sentence ends with the word that comes next. */
    private static final Pattern WORD_TWICE = Pattern.compile(" (\\w+)</b> (<a=\\w+>\\1</a>)");

    private record Action(String words, String action) {}

    private record WorldHero(String quest, String hero) {}

    private final Catalogue catalogue;
    private final RichText texts;
    private final SpokenTexts spoken;
    private final OutcomeReader outcomes;
    private final EarlierSteps earlier;
    private final Map<String, String> actions;
    /** The Hero of the world that a quest brings, by the path of the quest. */
    private final Map<String, String> worldHeroes;

    TaskReader(Export export, Catalogue catalogue, RichText texts, SpokenTexts spoken, OutcomeReader outcomes, EarlierSteps earlier) {
        this.catalogue = catalogue;
        this.texts = texts;
        this.spoken = spoken;
        this.outcomes = outcomes;
        this.earlier = earlier;
        actions = export.sql(ACTIONS_BY_THEIR_WORDS).query(Action.class).stream()
                .collect(toMap(Action::words, Action::action, (first, _) -> first));
        worldHeroes = export.sql(WORLD_HEROES).query(WorldHero.class).stream().collect(toMap(WorldHero::quest, WorldHero::hero, (first, _) -> first));
        export.bad().reportIfNone("Hero of the world that a quest brings", worldHeroes.keySet().stream());
    }

    /**
     * The tasks that the game can give after an answer: the likely ones first, and the way out at the end.
     *
     * @param stops where a path leads
     */
    List<JoinedTask> read(Quest quest, int answer, Function<String, Optional<Stop>> stops) {
        var same = new LinkedHashMap<Task, JoinedTask>();
        for (int version : earlier.versions(quest, answer)) {
            Task task = task(quest, answer, version, stops);
            Version read = inWords(quest.flow().choices().get(answer).steps().get(version), quest, stops);
            same.merge(task, new JoinedTask(task, List.of(version), List.of(read)), JoinedTask::with);
        }
        return WhenTasksCome.inOrder(JoinedTask.joinNumbers(same.values()));
    }

    /** With names for what the player did before, and for who has a trait. */
    private Version inWords(Version version, Quest quest, Function<String, Optional<Stop>> stops) {
        return version.picks() == null ? version : version.withPicks(version.picks().flatMap(condition ->
                condition.asksWhomThePlayerPlays() && condition.factions() != null ? withItsFactions(condition, quest)
                        : earlier.named(condition, quest, stops)));
    }

    /** Who can get the quest says already what all of its tasks ask for. */
    private Stream<Condition> withItsFactions(Condition trait, Quest quest) {
        boolean isAskedByAll = quest.answers().allMatch(answer -> quest.versions(answer).stream().allMatch(version ->
                Conditions.of(quest.flow().choices().get(answer).steps().get(version).picks()).contains(trait)));
        String names = trait.factions().stream().map(catalogue::withKey).map(Ref::name).collect(joining(", "));
        return isAskedByAll ? Stream.empty() : Stream.of(trait.saying(trait.plain() + " (" + names + ")"));
    }

    private Task task(Quest quest, int answer, int number, Function<String, Optional<Stop>> stops) {
        Version version = quest.flow().choices().get(answer).steps().get(number);
        String place = "$.choices[%d].steps[%d]".formatted(answer, number);
        Optional<Completion> completion = version.completion().stream().findFirst();
        boolean atOnce = completion.isEmpty() || completion.filter(TaskReader::holdsAlways).isPresent();
        return Task.builder()
                .objective(completion.flatMap(what -> Optional.ofNullable(what.sentence())).flatMap(this::objective).orElse(null))
                .atOnce(atOnce)
                .numbers(List.of())
                .story(TOLD.contains(version.objectiveState()) ? spoken.read(version.objective()) : Optional.empty())
                .action(completion.flatMap(what -> actionOf(what, place + ".completion[0]", quest.links())))
                .price(completion.map(what -> prices(what, place + ".completion[0]", quest.links())).orElse(List.of()))
                .when(List.of())
                .needs(List.of())
                .territory(Optional.empty())
                .instead(Optional.empty())
                .leadsTo(Optional.ofNullable(quest.next(answer, number)).flatMap(stops))
                .last(quest.next(answer, number) == null)
                .ifItFails(Optional.ofNullable(quest.fail(answer, number)).flatMap(stops))
                .failsWhen(version.failureConditions().stream().filter(failure -> !Boolean.TRUE.equals(failure.never()))
                        .map(QuestFlow.Failure::plain).toList())
                .slip(Stream.of(version.rewards(), version.conditionalRewards(), version.hiddenRewards()).flatMap(List::stream)
                        .anyMatch(Effect::isOnlyForThoseWhoHaveIt))
                .gives(Optional.of(outcomes.read(Stream.of(
                        OutcomeReader.Found.in(quest.path(), version.rewards(), place + ".rewards", quest.links()),
                        OutcomeReader.Found.in(quest.path(), version.conditionalRewards(), place + ".conditionalRewards", quest.links()),
                        OutcomeReader.Found.in(quest.path(), version.hiddenRewards(), place + ".hiddenRewards", quest.links()))
                        .flatMap(List::stream).toList(),
                        Conditions.of(version.picks())).map(outcome -> inTheWordsOfAQuest(withItsHero(outcome, quest)))))
                .build();
    }

    private Optional<List<Piece>> objective(Sentence sentence) {
        List<String> names = sentence.parameters().stream().flatMap(parameter -> spoken.written(parameter.key()).stream()).toList();
        return Optional.ofNullable(sentence.plain()).map(words -> withPopulations(CountedNames.in(words, names), sentence))
                .flatMap(words -> texts.read(WORD_TWICE.matcher(words).replaceAll("</b> $2")));
    }

    /** Some sentences lead to the Population that they ask for, and here all do. */
    private String withPopulations(String sentence, Sentence parts) {
        String words = sentence;
        for (Parameter part : parts.parameters()) {
            Optional<String> name = spoken.written(part.key()).filter(words::contains);
            Optional<String> population = part.records().stream().filter(record -> record.startsWith(EFFECT + "Population_")).findFirst();
            if (name.isPresent() && population.isPresent()) {
                words = words.replace(name.get(), "<a=%s>%s</a>".formatted(population.get().substring(EFFECT.length()), name.get()));
            }
        }
        return words;
    }

    /** The effect only says "the Hero the quest picks", and the Hero says which quest it is. */
    private Outcome withItsHero(Outcome outcome, Quest quest) {
        Optional<Ref> hero = outcome.sort() == Sort.HERO_JOINS && outcome.things().isEmpty()
                ? catalogue.at(worldHeroes.get(quest.path())) : Optional.empty();
        return hero.map(who -> outcome.toBuilder().things(List.of(who)).where(Optional.empty()).build()).orElse(outcome);
    }

    /** What comes from an event that the quest sets off has the words of events. The player only sees the quest. */
    private static Outcome inTheWordsOfAQuest(Outcome outcome) {
        return outcome.toBuilder()
                .where(outcome.where().map(where -> Conditions.withChosenThings(where.replace("the event picked", "the quest picks")))).build();
    }

    private static boolean holdsAlways(Completion completion) {
        return completion.sentence() != null && completion.sentence().plain() == null
                && completion.sentence().parameters().stream().anyMatch(parameter -> parameter.records().contains(HOLDS_ALWAYS));
    }

    private Optional<Ref> actionOf(Completion completion, String place, Map<String, String> links) {
        List<Parameter> parameters = completion.sentence() == null ? List.of() : completion.sentence().parameters();
        return IntStream.range(0, parameters.size()).filter(index -> ACTION.equals(parameters.get(index).field()))
                .mapToObj(index -> links.get(place + ".sentence.parameters[" + index + "].records[0]"))
                .flatMap(path -> catalogue.at(actions.getOrDefault(path, path)).stream()).findFirst();
    }

    private List<Price> prices(Completion completion, String place, Map<String, String> links) {
        List<QuestFlow.Price> prices = completion.price() == null ? List.of() : completion.price();
        return IntStream.range(0, prices.size()).mapToObj(index -> {
            QuestFlow.Price price = prices.get(index);
            String at = place + ".price[" + index + "]";
            What what = Json.word(What.values(), price.what());
            Optional<Ref> of = switch (what) {
                case MONEY -> Optional.of(catalogue.withKey("GameDust"));
                case INFLUENCE -> Optional.of(catalogue.withKey("GameInfluence"));
                default -> catalogue.at(links.get(at + ".record"));
            };
            return new Price(what, of, Optional.ofNullable(price.amount()).map(amount -> outcomes.amount(amount, links.get(at + ".amount.formula"))));
        }).toList();
    }

    /** What all tasks of an answer give, if it is the same for the player. What no page says of it can still differ. */
    static Optional<Outcomes> givenByAll(List<JoinedTask> tasks) {
        List<Outcomes> all = tasks.stream().flatMap(task -> task.task().gives().stream()).distinct().toList();
        if (all.stream().map(one -> List.of(one.shown(), one.notShown())).distinct().count() != 1) {
            return Optional.empty();
        }
        List<Outcome> unsaid = all.stream().flatMap(one -> one.unsaid().stream()).distinct().toList();
        return Optional.of(new Outcomes(all.getFirst().shown(), all.getFirst().notShown(), unsaid));
    }
}
