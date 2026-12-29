package ewshop.atelier;

import static java.util.Comparator.comparing;
import static java.util.function.Predicate.not;
import static java.util.stream.Collectors.joining;
import static java.util.stream.Collectors.toMap;
import static java.util.stream.Collectors.toSet;

import ewshop.atelier.Conditions.Condition;
import ewshop.atelier.QuestFlow.Completion;
import ewshop.atelier.QuestFlow.Parameter;
import ewshop.atelier.QuestFlow.Sentence;
import ewshop.atelier.QuestFlow.Version;
import ewshop.atelier.QuestFlows.Quest;
import ewshop.core.Piece;
import ewshop.core.Ref;
import ewshop.core.quest.Outcome;
import ewshop.core.quest.Outcome.Sort;
import ewshop.core.quest.Outcomes;
import ewshop.core.quest.Stop;
import ewshop.core.quest.Task;
import ewshop.core.quest.Task.Instead;
import ewshop.core.quest.Task.Price;
import ewshop.core.quest.Task.Rung;
import ewshop.core.quest.Task.What;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.regex.Pattern;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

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
    private static final String TURNS = "NumberOfTurnToValidate";
    /** "Be an Empire": everybody is one, so that the quest goes on by itself. */
    private static final String HOLDS_ALWAYS = "Tag_Empire_Major";
    private static final Set<String> TOLD = Set.of("text", "unfilled");
    /** The conditions for a place that can be about the player instead: whom he plays, and how he stands with others. */
    private static final Set<String> ABOUT_THE_PLAYER = Set.of("relation", "empireAffinity", "empireFaction", "inTheGame", "partnership", "treaty",
            Condition.EARLIER_STEP);
    /** What the game asks of a place that it looks for on the map. */
    private static final Set<String> ABOUT_A_PLACE = Set.of("tile", "territory", "reachable", "fortress", "biome");
    /** These can be about a place, too, and also about an army. */
    private static final Set<String> BESIDE_A_PLACE = Set.of("distance", "same");
    private static final String WORLD_HEROES = """
            SELECT to_path AS quest, from_path AS hero FROM edges
            WHERE json_pointer LIKE '/RecruitmentQuest/%' AND proof = 'proven' AND to_path IS NOT NULL
            """;
    /** "Defeat the <b>Guild's Army</b> <a=BattleArmy>Army</a>": the name in the sentence ends with the word that comes next. */
    private static final Pattern WORD_TWICE = Pattern.compile(" (\\w+)</b> (<a=\\w+>\\1</a>)");
    private static final Pattern LINK = Pattern.compile("<a=(\\w+)>");
    private static final String NO_OTHER = "if no other objective is possible";
    /** The game gives such a small weight to a task that is only there when no other is possible. */
    private static final int WAY_OUT = 100;
    /** As many times as heavy as the next one is a task that comes most often. */
    private static final int MOST = 2;

    private record Action(String words, String action) {}

    private record WorldHero(String quest, String hero) {}

    /**
     * A task with the versions that it stands for.
     *
     * @param task still without what depends on the others
     */
    record Joined(Task task, List<Integer> versions, List<Version> all) {

        int weight() {
            return all.stream().mapToInt(Version::weight).max().orElseThrow();
        }

        Optional<Completion> completion() {
            return all.getFirst().completion().stream().findFirst();
        }

        /** What has to be done. */
        Optional<String> words() {
            return completion().flatMap(what -> Optional.ofNullable(what.sentence())).flatMap(sentence -> Optional.ofNullable(sentence.plain()));
        }

        /** The number of the field in the sentence. */
        int number(String field) {
            return completion().orElseThrow().sentence().parameters().stream().filter(parameter -> field.equals(parameter.field()))
                    .flatMap(parameter -> Stream.ofNullable(parameter.amount())).findFirst().orElseThrow().value().intValueExact();
        }

        boolean hasCondition() {
            return all.stream().allMatch(version -> !aboutThePlayer(version).isEmpty());
        }

        /** Any one of these is enough. A version without a condition can always come, and then the others say nothing. */
        List<String> anyOf(Function<Version, List<Condition>> conditions, boolean isAlone) {
            List<Version> drawn = isAlone ? all : drawn();
            List<List<Condition>> each = drawn.stream().map(conditions).toList();
            if (each.stream().anyMatch(List::isEmpty)) {
                return List.of();
            }
            Stream<String> words = (task.numbers().isEmpty() ? each : List.of(forAnyNumber(each))).stream()
                    .flatMap(some -> WhenInWords.allOf(some.stream().map(Condition::inPlainWords).toList()).stream()).distinct();
            return WhenInWords.anyOf(Stream.concat(words, drawn.size() < all.size() ? Stream.of(NO_OTHER) : Stream.empty()).toList());
        }

        /** Without weight it is only there for when nothing else is possible, and then it asks for less. */
        private List<Version> drawn() {
            return weight() == 0 ? all : all.stream().filter(version -> version.weight() > 0).toList();
        }

        /** Never are both possible. */
        boolean excludes(Joined other) {
            return drawn().stream().allMatch(here -> other.drawn().stream().allMatch(there -> aboutThePlayer(here).stream()
                    .anyMatch(one -> aboutThePlayer(there).stream().anyMatch(another -> Opposites.are(one, another)))));
        }

        /** Where one number ends the next one begins. So only who has too little for the lowest or too much for the highest gets none. */
        private static List<Condition> forAnyNumber(List<List<Condition>> rising) {
            return Stream.concat(rising.getFirst().stream().filter(not(Condition::isALimitAbove)),
                    rising.getLast().stream().filter(Condition::isALimitAbove)).toList();
        }

        Joined with(Joined other) {
            return new Joined(task, Stream.of(versions, other.versions).flatMap(List::stream).toList(),
                    Stream.of(all, other.all).flatMap(List::stream).toList());
        }

        Joined as(Task other) {
            return new Joined(other, versions, all);
        }
    }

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
    List<Joined> read(Quest quest, int answer, Function<String, Optional<Stop>> stops) {
        var same = new LinkedHashMap<Task, Joined>();
        for (int version : earlier.versions(quest, answer)) {
            Task task = task(quest, answer, version, stops);
            Version read = inWords(quest.flow().choices().get(answer).steps().get(version), quest, stops);
            same.merge(task, new Joined(task, List.of(version), List.of(read)), Joined::with);
        }
        List<Joined> tasks = joinNumbers(same.values()).stream().sorted(comparing(Joined::weight, Comparator.reverseOrder())).toList();
        return withTheUsualOne(tasks.stream().map(task -> task.as(whenItComes(task, tasks))).toList());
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

    /** The game draws one of those that are possible, by weight. Two that never are possible at once are no rivals. */
    private static List<Joined> withTheUsualOne(List<Joined> tasks) {
        List<Joined> drawn = drawnFrom(tasks);
        if (drawn.isEmpty()) {
            return tasks;
        }
        Joined usual = drawn.getFirst();
        List<Joined> rivals = drawn.stream().skip(1).filter(not(usual::excludes)).toList();
        boolean isUsual = !rivals.isEmpty() && rivals.stream().allMatch(rival -> usual.weight() >= MOST * rival.weight());
        return tasks.stream().map(task -> task == usual ? task.as(task.task().toBuilder().mostOften(isUsual).build()) : task).toList();
    }

    private static List<Joined> drawnFrom(List<Joined> tasks) {
        return tasks.stream().filter(task -> task.task().instead().isEmpty()).toList();
    }

    /** What the player has or did decides, and the game never has a choice. */
    static boolean areDecided(List<Joined> tasks) {
        List<Joined> drawn = drawnFrom(tasks);
        return drawn.size() > 1 && drawn.stream().allMatch(one -> drawn.stream().allMatch(other -> one == other || one.excludes(other)));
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
        return Optional.ofNullable(sentence.plain())
                .flatMap(words -> texts.read(WORD_TWICE.matcher(CountedNames.in(words, names)).replaceAll("</b> $2")));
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

    /** "Have 800 Dust", "Have 1,000 Dust" and so on are one task. The higher number is for those who have the lower one already. */
    private static List<Joined> joinNumbers(Collection<Joined> tasks) {
        var rows = new ArrayList<List<Joined>>();
        for (Joined task : tasks) {
            rows.stream().filter(row -> row.stream().allMatch(other -> numberThatDiffers(other, task).isPresent())).findFirst()
                    .ifPresentOrElse(row -> row.add(task), () -> rows.add(new ArrayList<>(List.of(task))));
        }
        return rows.stream().flatMap(row -> joinNumbers(row).stream()).toList();
    }

    private static List<Joined> joinNumbers(List<Joined> row) {
        if (row.size() == 1) {
            return row;
        }
        String field = numberThatDiffers(row.get(0), row.get(1)).orElseThrow();
        List<Joined> rising = row.stream().sorted(comparing(one -> one.number(field))).toList();
        if (!rising.stream().skip(1).allMatch(TaskReader::isForThoseWhoHaveMore)) {
            return row;
        }
        List<Rung> numbers = rising.stream().map(one -> new Rung(one.number(field), turns(one))).toList();
        Joined all = rising.stream().reduce(Joined::with).orElseThrow();
        return List.of(all.as(all.task().toBuilder().numbers(numbers).build()));
    }

    private static Optional<Integer> turns(Joined task) {
        boolean says = task.completion().orElseThrow().sentence().parameters().stream().anyMatch(parameter -> TURNS.equals(parameter.field()));
        return says ? Optional.of(task.number(TURNS)).filter(turns -> turns > 0) : Optional.empty();
    }

    /** It asks for something that is done already, or for a game that has gone on for a while. */
    private static boolean isForThoseWhoHaveMore(Joined task) {
        return task.all().stream().allMatch(version -> Conditions.of(version.onlyIf()).stream().anyMatch(not(Condition::absent)));
    }

    /** The field of the one number in which two tasks differ. */
    private static Optional<String> numberThatDiffers(Joined one, Joined other) {
        Optional<Completion> here = one.completion().filter(completion -> completion.sentence() != null);
        Optional<Completion> there = other.completion().filter(completion -> completion.sentence() != null);
        if (here.isEmpty() || there.isEmpty() || !here.get().type().equals(there.get().type())
                || !withoutObjective(one).equals(withoutObjective(other))) {
            return Optional.empty();
        }
        List<Parameter> left = withoutTurns(here.get());
        List<Parameter> right = withoutTurns(there.get());
        if (!thingsIn(one).equals(thingsIn(other))
                || !left.stream().map(Parameter::withoutAmount).toList().equals(right.stream().map(Parameter::withoutAmount).toList())) {
            return Optional.empty();
        }
        List<@Nullable String> fields = IntStream.range(0, left.size())
                .filter(index -> !Objects.equals(left.get(index).amount(), right.get(index).amount()))
                .mapToObj(index -> left.get(index).field()).distinct().toList();
        return fields.size() == 1 ? Optional.ofNullable(fields.getFirst()) : Optional.empty();
    }

    /** What the sentence links to. "Have 7 Works" and "Have 10 Forums" are two tasks, even if the game counts the same for both. */
    private static List<String> thingsIn(Joined task) {
        return LINK.matcher(task.words().orElse("")).results().map(link -> link.group(1)).toList();
    }

    /** How long it has to hold differs from number to number, or stands only with the highest one. */
    private static List<Parameter> withoutTurns(Completion completion) {
        return completion.sentence().parameters().stream()
                .filter(parameter -> !TURNS.equals(parameter.field()) && parameter.atRunTime() == null).toList();
    }

    private static Task withoutObjective(Joined joined) {
        return joined.task().toBuilder().objective(null).build();
    }

    private static Task whenItComes(Joined task, List<Joined> all) {
        List<Version> likely = all.stream().flatMap(one -> one.all().stream())
                .filter(version -> version.weight() * WAY_OUT > all.getFirst().weight()).toList();
        boolean isWayOut = !likely.isEmpty() && task.all().stream().noneMatch(likely::contains) && (task.weight() == 0 || !task.hasCondition());
        boolean isAlone = all.size() == 1;
        List<String> when = task.anyOf(TaskReader::aboutThePlayer, isAlone);
        return task.task().toBuilder()
                .when(when)
                .needs(when.isEmpty() ? task.anyOf(TaskReader::withAName, isAlone) : List.of())
                .territory(task.words()
                        .flatMap(words -> TerritoryWords.of(words, task.all().stream().map(version -> Conditions.of(version.picks())).toList())))
                .instead(isWayOut ? insteadOf(task, likely) : Optional.empty())
                .build();
    }

    /** The way out comes only where all others are impossible, so what one of them needs besides says enough. */
    private static Optional<Instead> insteadOf(Joined wayOut, List<Version> likely) {
        Set<String> alsoForTheWayOut = wayOut.all().stream().flatMap(TaskReader::all).map(Condition::plain).collect(toSet());
        List<List<Condition>> needed = likely.stream()
                .map(version -> all(version).filter(condition -> !alsoForTheWayOut.contains(condition.plain())).toList()).toList();
        if (needed.stream().anyMatch(TaskReader::isOnlyAPlace)) {
            return Optional.of(Instead.NO_PLACE);
        }
        boolean canBeSeen = needed.stream().allMatch(conditions -> !conditions.isEmpty() && conditions.stream().noneMatch(Condition::isAMark));
        return canBeSeen || wayOut.weight() == 0 ? Optional.of(Instead.OTHERWISE) : Optional.empty();
    }

    private static Stream<Condition> all(Version version) {
        return Stream.of(Conditions.of(version.onlyIf()), Conditions.of(version.picks())).flatMap(List::stream);
    }

    private static boolean isOnlyAPlace(List<Condition> conditions) {
        return conditions.stream().anyMatch(condition -> ABOUT_A_PLACE.contains(condition.type()))
                && conditions.stream().allMatch(condition -> ABOUT_A_PLACE.contains(condition.type()) || BESIDE_A_PLACE.contains(condition.type()));
    }

    private static List<Condition> aboutThePlayer(Version version) {
        return Stream.concat(Conditions.of(version.onlyIf()).stream(),
                Conditions.of(version.picks()).stream()
                        .filter(condition -> ABOUT_THE_PLAYER.contains(condition.type()) || condition.asksWhomThePlayerPlays()
                                || condition.countsWhatSomebodyHas())).toList();
    }

    /** Those that a player can look for himself. */
    private static List<Condition> withAName(Version version) {
        return all(version).filter(condition -> !condition.isBetweenTwoPicks()).toList();
    }

    /** What all tasks of an answer give, if it is the same for the player. What no page says of it can still differ. */
    static Optional<Outcomes> givenByAll(List<Joined> tasks) {
        List<Outcomes> all = tasks.stream().flatMap(task -> task.task().gives().stream()).distinct().toList();
        if (all.stream().map(one -> List.of(one.shown(), one.notShown())).distinct().count() != 1) {
            return Optional.empty();
        }
        List<Outcome> unsaid = all.stream().flatMap(one -> one.unsaid().stream()).distinct().toList();
        return Optional.of(new Outcomes(all.getFirst().shown(), all.getFirst().notShown(), unsaid));
    }
}
