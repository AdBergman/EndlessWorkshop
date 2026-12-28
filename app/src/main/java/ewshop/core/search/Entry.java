package ewshop.core.search;

import static java.util.stream.Collectors.counting;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.joining;
import static java.util.stream.Collectors.toMap;

import ewshop.core.EffectLine;
import ewshop.core.Piece;
import ewshop.core.Ref;
import ewshop.core.Thing;
import ewshop.core.Unit;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.regex.Pattern;
import java.util.stream.Stream;

/**
 * Something that can be found.
 *
 * @param ref   where it leads. A higher level of a District leads to that District, under its own name
 * @param about its name, kind and faction, and the class of a unit, so that "lantern infantry" finds the infantry of the Lantern Guild
 */
record Entry(Ref ref, Optional<Ref> faction, Words name, Words about, List<Line> lines) {
    private static final Pattern END_OF_SENTENCE = Pattern.compile("(?<=[.!?])\\s+|\\n+");
    private static final Pattern SPACES = Pattern.compile("[\\s\\u00a0]+");
    private static final Pattern NUMBER = Pattern.compile("\\d+(\\.\\d+)?");
    /** "+7 Oil" can stand on every unit. Such a line is a value; it does not say what is special about one of them. */
    private static final int THINGS_WITH_A_VALUE = 100;

    /** An effect or a sentence, as it is shown and as it is compared. */
    record Line(String text, Words words) {}

    static List<Entry> of(List<Thing> things, List<Unit> units) {
        Map<String, String> classes = units.stream().collect(toMap(unit -> unit.ref().key(), unit -> unit.unitClass().name()));
        Map<String, Long> thingsWith = things.stream().flatMap(thing -> texts(thing).map(Entry::withoutNumbers).distinct())
                .collect(groupingBy(Function.identity(), counting()));
        return things.stream().map(thing -> of(thing, classes.getOrDefault(thing.ref().key(), ""),
                texts(thing).filter(text -> thingsWith.get(withoutNumbers(text)) < THINGS_WITH_A_VALUE))).toList();
    }

    private static Entry of(Thing thing, String unitClass, Stream<String> texts) {
        String name = thing.ref().name();
        Ref ref = thing.levelOf().map(district -> new Ref(district.kind(), district.key(), name)).orElse(thing.ref());
        String about = String.join(" ", name, ref.kind().name().replace('_', ' '), thing.faction().map(Ref::name).orElse(""), unitClass);
        return new Entry(ref, thing.faction(), Words.of(name), Words.of(about), texts.map(text -> new Line(text, Words.of(text))).toList());
    }

    private static String withoutNumbers(String text) {
        return NUMBER.matcher(text).replaceAll("");
    }

    /** What it does stands before what is told about it. A heading alone, such as "When it burns:", says nothing. */
    private static Stream<String> texts(Thing thing) {
        Stream<String> sentences = thing.text().stream().flatMap(text -> END_OF_SENTENCE.splitAsStream(plain(text)));
        return Stream.concat(effects(thing.effects()).stream(), sentences).map(text -> SPACES.matcher(text).replaceAll(" ").strip())
                .filter(text -> !text.isEmpty() && !text.endsWith(":"));
    }

    /** A line under "When it burns:" says little without it, so the two are one text. */
    private static List<String> effects(List<EffectLine> lines) {
        var effects = new ArrayList<String>();
        String heading = "";
        for (EffectLine line : lines) {
            String text = plain(line.text());
            if (!line.under()) {
                heading = text;
            }
            effects.add(line.under() ? heading + " " + text : text);
        }
        return effects;
    }

    /** Icons separate words on a page: Food, Industry and Dust can follow each other without a space. */
    private static String plain(List<Piece> text) {
        return text.stream().map(piece -> (piece.icon().isPresent() ? " " : "") + piece.text().orElse("")).collect(joining());
    }
}
