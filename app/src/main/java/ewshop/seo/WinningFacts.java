package ewshop.seo;

import ewshop.domain.InWords;
import ewshop.domain.Ref;
import ewshop.domain.Winning;
import ewshop.domain.Winning.Condition;
import ewshop.domain.Winning.Path;
import java.util.List;
import java.util.stream.Stream;

/** What a path to victory asks for, and which path asks for a goal. */
record WinningFacts(Winning winning, Names names, GameWords words) {

    Facts of(Path path) {
        return Facts.builder().parts(List.of(Parts.part("Goals", path.conditions().size(),
                Parts.rows(path.conditions().stream().map(goal -> Parts.row(link(goal.ref()), "", text(goal))).toList()))))
                .description(Stream.concat(path.text().stream().map(GameWords::plain).map(GameWords::withAStop),
                        Stream.of("It asks for " + InWords.inOneSentence(path.conditions().stream().map(goal -> goal.ref().name()).toList(), "and") + "."))
                        .toList()).build();
    }

    /** The map decides some numbers. The site works them out from its size, and here "…" stands for them. */
    Html text(Condition goal) {
        if (goal.text() == null) {
            return Html.styled("p", "muted", Html.text("The game's data does not say its goal."));
        }
        return Html.all(words.text(goal.text()), goal.byMap().map(byMap -> Html.all(Html.text(" … "), words.text(byMap.unit()),
                Html.styled("small", "note", Html.text("The number depends on the map.")))).orElse(Html.NOTHING));
    }

    Facts of(Condition goal) {
        List<Ref> paths = winning.paths().stream().filter(path -> path.conditions().contains(goal)).map(Path::ref).toList();
        return Facts.builder().parts(List.of(
                Parts.part("Victory path", 0, Html.tag("p", names.inOneLine(paths))),
                Parts.part("Requirements", 0, Parts.pairs(Stream.concat(Stream.of(Parts.pair("Technologies", names.inOneLine(goal.technologies()))),
                        goal.monument().stream().map(monument -> Parts.pair("Buildings", Html.text(monument.count() + " × "), link(monument.building()))))
                        .toList())))).build();
    }

    private Html link(Ref thing) {
        return Html.link(names.addresses().of(thing), thing.name());
    }
}
