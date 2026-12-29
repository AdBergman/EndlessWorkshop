package ewshop.encyclopedia;

import static java.util.Comparator.comparing;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.joining;
import static java.util.stream.Collectors.toList;

import ewshop.core.Ref;
import ewshop.core.Source;
import ewshop.core.Source.Opens;
import ewshop.core.Source.Way;
import ewshop.encyclopedia.Names.Named;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;

/** The ways to get a thing, the surest first, with links to what gives it. The words are those of {@code frontend/src/game/sources.ts}. */
record Ways(Names names, ForWhom forWhom) {

    /** @param owners the factions that can have the thing; an empty list means all of them */
    Html part(String title, List<Source> sources, List<Ref> owners) {
        return Parts.part(title, 0, Parts.pairs(pairs(sources, owners)));
    }

    /** Without evolving a unit: what it evolves from tells that. */
    List<Html> pairs(List<Source> sources, List<Ref> owners) {
        var byWay = sources.stream().filter(source -> source.way() != Way.EVOLUTION).sorted(comparing(Ways::rank))
                .collect(groupingBy(Source::way, LinkedHashMap::new, toList()));
        return byWay.entrySet().stream().map(way -> Parts.pair(word(way.getKey()), whatGivesIt(way.getValue(), owners))).toList();
    }

    private static int rank(Source source) {
        return switch (source.way()) {
            case STARTING_ARMY -> 0;
            case TECHNOLOGY, MINOR_FACTION -> source.sometimes() ? 4 : 1;
            case QUEST, EVENT, WORLD_HERO -> 4;
            default -> source.sometimes() ? 4 : 2;
        };
    }

    private Html whatGivesIt(List<Source> same, List<Ref> owners) {
        List<Named> linked = same.stream().flatMap(source -> source.from().map(from -> new Named(from, note(source, owners))).stream()).toList();
        String others = same.stream().filter(source -> source.from().isEmpty()).map(source -> withoutAPage(source, owners)).distinct().collect(joining(", "));
        return Html.all(names.withNotes(linked), Html.text(linked.isEmpty() || others.isEmpty() ? others : "; " + others));
    }

    private String withoutAPage(Source source, List<Ref> owners) {
        String note = note(source, owners);
        return source.name().map(name -> note.isEmpty() ? name : name + " (" + note + ")").orElseGet(() -> switch (source.way()) {
            case MARKET -> "for hire on the Marketplace";
            case PROFILE -> "it comes with your profile, from outside the game";
            default -> note.isEmpty() ? "the game has no name for it" : note;
        });
    }

    private String note(Source source, List<Ref> owners) {
        return Stream.of(source.answer().map(answer -> "if you answer " + answer), source.step().map(step -> "step " + step),
                        source.era().map(era -> "Era " + era), source.opens().filter(opens -> opens == Opens.RESEARCH).map(_ -> "lets you research it"),
                        Optional.of(source.oneOf().map(many -> "one of " + many).orElse("one of several")).filter(_ -> source.oneOfSeveral()),
                        forWhom.among(owners).words(source.onlyFor()),
                        Optional.of("not in every version of it").filter(_ -> source.sometimes()))
                .flatMap(Optional::stream).collect(joining(", "));
    }

    private static String word(Way way) {
        return switch (way) {
            case ABILITY -> "Ability";
            case DRAW -> "Hero Draft";
            case ERA_EFFECT -> "Era effect";
            case EVENT -> "Event";
            case EVOLUTION -> "Evolution";
            case GAUGE -> "Gauge";
            case HERO_GEAR -> "A Hero has it";
            case HERO_SKILL -> "Hero skill";
            case IMPROVEMENT -> "Improvement";
            case MARKET -> "Mercenary";
            case MINOR_FACTION -> "Minor faction";
            case POPULATION -> "Population";
            case PROFILE -> "Profile";
            case QUEST -> "Quest";
            case STARTING_ARMY -> "Starting army";
            case TECHNOLOGY -> "Technology";
            case TRAIT -> "Trait";
            case VICTORY_PATH -> "Victory path";
            case WORLD_HERO -> "World hero";
        };
    }
}
