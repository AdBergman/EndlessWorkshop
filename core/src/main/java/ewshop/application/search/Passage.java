package ewshop.application.search;

import static java.util.Comparator.comparing;
import static java.util.stream.Collectors.joining;

import ewshop.application.search.Entry.Line;
import ewshop.application.search.Spot.Part;
import ewshop.domain.Ref;
import ewshop.domain.quest.Amount;
import ewshop.domain.quest.Answer;
import ewshop.domain.quest.Event;
import ewshop.domain.quest.Outcome;
import ewshop.domain.quest.Outcomes;
import ewshop.domain.quest.Page;
import ewshop.domain.quest.Quest;
import ewshop.domain.quest.Task;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.IntStream;
import java.util.stream.Stream;

/** A sentence of a quest or an event. */
record Passage(Spot spot, Line line) {

    /** The best first. */
    static List<Passage> of(Quest quest) {
        var all = new Collector();
        all.addAnswers(quest.answers());
        quest.text().ifPresent(text -> all.add(Spot.of(Part.STORY), Entry.sentences(text)));
        all.addTalk(Spot.of(Part.TALK), quest.opening());
        quest.talks().forEach(talk -> {
            var spot = new Spot(Part.TALK, Optional.of(talk.answer()), Optional.empty(), Optional.empty());
            all.addTalk(spot, talk.before());
            all.addTalk(spot, talk.after());
        });
        return all.bestFirst();
    }

    /** The best first. */
    static List<Passage> of(Event event) {
        var all = new Collector();
        all.addTalk(Spot.of(Part.TALK), event.opening());
        for (int answer = 0; answer < event.answers().size(); answer++) {
            var spot = new Spot(Part.ANSWER, Optional.of(answer), Optional.empty(), Optional.empty());
            Event.Choice choice = event.answers().get(answer);
            all.add(spot, Stream.of(choice.word()));
            all.add(spot.in(Part.STORY), choice.says().stream());
            all.addRewards(spot, choice.gives());
            all.addTalk(spot.in(Part.TALK), event.after().get(answer));
        }
        return all.bestFirst();
    }

    private static final class Collector {
        private final List<Passage> all = new ArrayList<>();

        List<Passage> bestFirst() {
            return all.stream().sorted(comparing(passage -> passage.spot.in())).toList();
        }

        void add(Spot spot, Stream<String> lines) {
            lines.forEach(line -> add(spot, line, line));
        }

        /** @param words also with numbers that are not in the line, but on the screen of some players */
        private void add(Spot spot, String line, String words) {
            all.add(new Passage(spot.with(line), new Line(line, Words.of(words))));
        }

        void addAnswers(List<Answer> answers) {
            for (int number = 0; number < answers.size(); number++) {
                Answer answer = answers.get(number);
                var spot = new Spot(Part.ANSWER, Optional.of(number), Optional.empty(), Optional.empty());
                add(spot, answer.word().stream());
                answer.gives().ifPresent(gives -> addRewards(spot, gives));
                IntStream.range(0, answer.tasks().size()).forEach(task ->
                        addTask(new Spot(Part.TASK, spot.answer(), Optional.of(task), Optional.empty()), answer.tasks().get(task)));
            }
        }

        /** The sentence has only the lowest number, and the player may see a higher one. */
        private void addTask(Spot spot, Task task) {
            if (task.objective() != null) {
                String objective = Entry.sentences(task.objective()).collect(joining(" "));
                add(spot, objective, objective + task.numbers().stream().map(rung -> " " + rung.number()).collect(joining()));
            }
            task.story().ifPresent(story -> add(spot.in(Part.STORY), Entry.sentences(story)));
            task.gives().ifPresent(gives -> addRewards(spot, gives));
        }

        void addRewards(Spot place, Outcomes gives) {
            Spot spot = place.in(Part.REWARD);
            Stream.concat(gives.shown().stream(), gives.notShown().stream()).forEach(outcome -> {
                Stream.concat(outcome.things().stream().map(Ref::name), outcome.names().stream()).distinct()
                        .forEach(name -> add(spot, name, numbers(outcome) + name));
                add(spot, Entry.effects(outcome.does()).stream());
                add(spot, outcome.text().stream().flatMap(Entry::sentences));
                add(spot, outcome.opens().stream().map(Ref::name));
            });
        }

        /** "60 80 100 " for what grows with the Eras. */
        private static String numbers(Outcome outcome) {
            Stream<String> one = outcome.amount().flatMap(Amount::value).map(value -> value.abs().toPlainString()).stream();
            Stream<String> several = outcome.amount().flatMap(Amount::by).stream().flatMap(table -> table.values().stream())
                    .map(value -> String.valueOf(Math.abs(value)));
            return Stream.concat(one, several).map(number -> number + " ").collect(joining());
        }

        void addTalk(Spot spot, List<Page> pages) {
            pages.forEach(page -> add(spot, Entry.sentences(page.text())));
        }
    }
}
