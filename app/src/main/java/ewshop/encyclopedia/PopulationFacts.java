package ewshop.encyclopedia;

import static java.util.stream.Collectors.joining;

import ewshop.core.Ref;
import ewshop.core.Yield;
import ewshop.core.faction.MajorFaction;
import ewshop.core.faction.Population;
import ewshop.core.faction.Step;
import ewshop.core.faction.WinningOver.OtherMeal;
import ewshop.encyclopedia.Facts.Fact;
import ewshop.encyclopedia.Names.Named;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Stream;

/** What the page Factions says about a people, with its words: {@code frontend/src/factions/People.tsx}. */
class PopulationFacts {
    private static final String COUNTED = "The numbers count your whole empire. A bonus you have reached stays, even if you fall below the number later.";

    private final Map<Ref, Integer> baseFoodCost;
    private final Map<String, List<Yield.Kind>> noUseFor;
    private final String otherMeals;
    private final Names names;
    private final GameWords words;

    /** @param noUseFor the yields that are worth nothing to a faction, by its key */
    PopulationFacts(Map<Ref, Integer> baseFoodCost, Map<String, List<Yield.Kind>> noUseFor, List<OtherMeal> otherMeals, Names names, GameWords words) {
        this.baseFoodCost = baseFoodCost;
        this.noUseFor = noUseFor;
        this.otherMeals = inWords(otherMeals);
        this.names = names;
        this.words = words;
    }

    /** Of the people that only this faction has. */
    Facts of(Population people, MajorFaction faction) {
        return of(people, !noUseFor.getOrDefault(faction.ref().key(), List.of()).contains(Yield.Kind.FOOD), "");
    }

    /** Of people that can live with many factions. */
    Facts of(Population people) {
        return of(people, true, otherMeals);
    }

    /** @param food it makes them grow */
    private Facts of(Population people, boolean food, String otherMeals) {
        var numbers = new ArrayList<>(List.of(new Fact("Eats", meal(people).orElse("Not known"))));
        Optional.ofNullable(baseFoodCost.get(people.ref())).filter(_ -> food).ifPresent(cost -> numbers.add(new Fact("Base food cost",
                cost + (people.eats() == null ? "" : " " + people.eats().of().name()))));
        String below = Stream.of(work(people), otherMeals).filter(sentence -> !sentence.isEmpty()).collect(joining(" "));
        List<Html> steps = people.collection().stream().map(this::step).toList();
        return Facts.builder().numbers(numbers).below(below.isEmpty() ? Html.NOTHING : Html.styled("p", "muted", Html.text(below)))
                .parts(List.of(
                        Parts.part("What enough of them bring", 0, steps.isEmpty() ? Html.NOTHING : Html.styled("p", "muted", Html.text(COUNTED)),
                                Parts.pairs(steps)),
                        Parts.part("Made by", people.madeBy().size(), people.madeBy().isEmpty() ? Html.NOTHING : names.byKind(Named.all(people.madeBy())))))
                .description(description(people)).build();
    }

    private static Optional<String> meal(Population people) {
        return Optional.ofNullable(people.eats()).map(food -> food.amount() + " " + food.of().name() + " each turn");
    }

    /** "“on Artisans” and “on Scribes”: only while it works as one." */
    private static String work(Population people) {
        List<String> work = people.work().stream().map(name -> "“on " + name + "”").toList();
        return work.isEmpty() ? "" : EntryWords.inOneSentence(work, "and") + ": only while it works as one.";
    }

    private Html step(Step step) {
        Html opens = step.opens().isEmpty() ? Html.NOTHING : Html.tag("p", Html.text("Opens "), names.inOneLine(step.opens()));
        return Parts.pair("With " + step.at() + exceptions(step), opens, words.effects(step.effects(), List.of()));
    }

    /** " (the Aspects: 3)". */
    private static String exceptions(Step step) {
        return step.exceptions().stream().map(other -> " (" + ForWhom.names(other.factions()) + ": " + other.at() + ")").collect(joining());
    }

    /** The same as {@code otherMealsInWords} in {@code frontend/src/factions/minor/words.ts}. */
    private static String inWords(List<OtherMeal> meals) {
        List<String> each = meals.stream().map(meal -> "with the " + meal.faction().name() + " each "
                + meal.into().map(what -> "turns into " + what.name())
                .or(() -> meal.paidIn().map(what -> "costs as much " + what.name() + " instead")).orElse("eats nothing")).toList();
        return each.isEmpty() ? "" : "Not every faction feeds them: " + EntryWords.inOneSentence(each, "and") + ".";
    }

    /** "+3 Approval on Scribes. With 5: opens Noquensii Playhouse. With 15: +1 Influence on Noquensii Population." */
    private static List<String> description(Population people) {
        Stream<String> steps = people.collection().stream().map(step -> "With " + step.at() + ": " + Stream.of(
                Optional.of("opens " + EntryWords.inOneSentence(step.opens().stream().map(Ref::name).toList(), "and") + ".").filter(_ -> !step.opens().isEmpty()),
                Optional.of(GameWords.sentences(step.effects())).filter(does -> !does.isEmpty())).flatMap(Optional::stream).collect(joining(" ")));
        return Stream.of(Stream.of(GameWords.sentences(people.effects())).filter(does -> !does.isEmpty()), steps,
                meal(people).map(meal -> "Eats " + meal + ".").stream()).flatMap(sentences -> sentences).toList();
    }
}
