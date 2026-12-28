package ewshop.core.search;

import static java.util.stream.Collectors.counting;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.joining;
import static java.util.stream.Collectors.toMap;

import ewshop.core.EffectLine;
import ewshop.core.Kind;
import ewshop.core.Piece;
import ewshop.core.Ref;
import ewshop.core.Thing;
import ewshop.core.Unit;
import ewshop.core.quest.Event.Choice;
import ewshop.core.quest.Place;
import ewshop.core.quest.Quests;
import java.util.ArrayList;
import java.util.HashMap;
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
 * @param place of a quest, in the story of its faction
 * @param about its name, kind and faction, and the class of a unit, so that "lantern infantry" finds the infantry of the Lantern Guild
 * @param facts of a unit, whose lines only tell a tale about it
 */
record Entry(Ref ref, Optional<Ref> faction, Optional<Place> place, Words name, Words about, Optional<Line> facts, List<Line> lines) {
    private static final Pattern END_OF_SENTENCE = Pattern.compile("(?<=[.!?])\\s+|\\n+");
    private static final Pattern SPACES = Pattern.compile("[\\s\\u00a0]+");
    /** The game's texts have a hyphen there, and every page prints the real sign. */
    private static final Pattern MINUS = Pattern.compile("(?<=^|\\s)-(?=\\d)");
    /** For a word of the game, whose first sentence often only says that it exists. */
    private static final int MOST_LETTERS = 300;
    private static final Pattern NUMBER = Pattern.compile("\\d+(\\.\\d+)?");
    /** "+7 Oil" can stand on every unit. Such a line is a value; it does not say what is special about one of them. */
    private static final int THINGS_WITH_A_VALUE = 100;

    /** What a hit shows when its name is what was typed. */
    Optional<Line> firstWords() {
        if (facts.isPresent()) {
            return facts;
        }
        if (ref.kind() != Kind.TERM || lines.isEmpty()) {
            return lines.stream().findFirst();
        }
        String said = lines.getFirst().text;
        for (Line line : lines.subList(1, lines.size())) {
            if (said.length() + line.text.length() >= MOST_LETTERS) {
                break;
            }
            said += " " + line.text;
        }
        return Optional.of(Line.of(said));
    }

    /** "Retaliation" for whoever types "retaliate": a player asks with the verb, and the game explains the noun. */
    boolean isNounOf(String verb) {
        String noun = String.join(" ", name.each());
        String stem = verb.replaceFirst("e$", "");
        return ref.kind() == Kind.TERM && (noun.equals(stem + "ion") || noun.equals(stem + "ation"));
    }

    /** An effect or a sentence, as it is shown and as it is compared. */
    record Line(String text, Words words) {
        static Line of(String text) {
            return new Line(text, Words.of(text));
        }
    }

    static List<Entry> of(List<Thing> things, List<Unit> units, Quests quests) {
        Map<String, Unit> unitsByKey = units.stream().collect(toMap(unit -> unit.ref().key(), Function.identity()));
        Map<String, Place> places = quests.quests().stream().filter(quest -> quest.place().isPresent())
                .collect(toMap(quest -> quest.ref().key(), quest -> quest.place().orElseThrow()));
        Map<String, String> buttons = buttons(quests);
        Map<String, Long> thingsWith = things.stream().flatMap(thing -> texts(thing).map(Entry::withoutNumbers).distinct())
                .collect(groupingBy(Function.identity(), counting()));
        return things.stream().map(thing -> of(thing, Optional.ofNullable(places.get(thing.ref().key())),
                Optional.ofNullable(unitsByKey.get(thing.ref().key())), Stream.concat(Stream.ofNullable(buttons.get(thing.ref().key())),
                        texts(thing).filter(text -> thingsWith.get(withoutNumbers(text)) < THINGS_WITH_A_VALUE)))).toList();
    }

    /** "Hunt Down / Ensnare", by the key of the quest or event that asks. */
    private static Map<String, String> buttons(Quests quests) {
        var buttons = new HashMap<String, String>();
        quests.quests().forEach(quest -> buttons.put(quest.ref().key(), together(quest.answers().stream().flatMap(answer -> answer.word().stream()))));
        quests.events().forEach(event -> buttons.put(event.ref().key(), together(event.answers().stream().map(Choice::word))));
        buttons.values().removeIf(String::isEmpty);
        return buttons;
    }

    private static String together(Stream<String> words) {
        return words.distinct().collect(joining(" / "));
    }

    private static Entry of(Thing thing, Optional<Place> place, Optional<Unit> unit, Stream<String> texts) {
        String name = thing.ref().name();
        Ref ref = thing.levelOf().map(district -> new Ref(district.kind(), district.key(), name)).orElse(thing.ref());
        String faction = thing.faction().or(() -> place.map(Place::faction)).map(Ref::name).orElse("");
        String about = String.join(" ", name, ref.kind().name().replace('_', ' '), faction, unit.map(one -> one.unitClass().name()).orElse(""));
        return new Entry(ref, thing.faction(), place, Words.of(name), Words.of(about), unit.map(Entry::facts).map(Line::of),
                texts.map(Line::of).toList());
    }

    /** "Infantry · Era 4 · Shield Mastery I, Defensive Aura II". */
    private static String facts(Unit unit) {
        List<String> ofItsClass = List.of(unit.unitClass().name().split(" "));
        String abilities = unit.abilities().stream().map(Ref::name).filter(ability -> !ofItsClass.contains(ability)).distinct().collect(joining(", "));
        String era = unit.fromTheStart() ? "From the start" : unit.era().map(number -> "Era " + number).orElse("");
        return Stream.of(unit.unitClass().name(), era, abilities).filter(fact -> !fact.isEmpty()).collect(joining(" · "));
    }

    private static String withoutNumbers(String text) {
        return NUMBER.matcher(text).replaceAll("");
    }

    /** What it does stands before what is told about it. A heading alone, such as "When it burns:", says nothing. */
    private static Stream<String> texts(Thing thing) {
        return Stream.concat(effects(thing.effects()).stream(), thing.text().stream().flatMap(Entry::sentences))
                .filter(text -> !text.isEmpty() && !text.endsWith(":"));
    }

    static Stream<String> sentences(List<Piece> text) {
        return END_OF_SENTENCE.splitAsStream(plain(text)).map(Entry::withSingleSpaces).filter(sentence -> !sentence.isEmpty());
    }

    private static String withSingleSpaces(String text) {
        return MINUS.matcher(SPACES.matcher(text).replaceAll(" ").strip()).replaceAll("−");
    }

    /**
     * A line under "When it burns:" says little without it, so the two are one text. In some texts, of traits above all, the game prints both as
     * equal lines.
     */
    static List<String> effects(List<EffectLine> lines) {
        var effects = new ArrayList<String>();
        String heading = "";
        boolean isMarked = lines.stream().anyMatch(EffectLine::under);
        for (EffectLine line : isMarked ? lines : EffectLine.underTheirHeadings(lines)) {
            String text = plain(line.text());
            if (!line.under()) {
                heading = text;
            }
            effects.add(withSingleSpaces(line.under() ? heading + " " + text : text));
        }
        return effects;
    }

    /** Icons separate words on a page: Food, Industry and Dust can follow each other without a space. */
    private static String plain(List<Piece> text) {
        return text.stream().map(piece -> (piece.icon().isPresent() ? " " : "") + piece.text().orElse("")).collect(joining());
    }
}
