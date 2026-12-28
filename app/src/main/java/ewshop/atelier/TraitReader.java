package ewshop.atelier;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.joining;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toList;

import ewshop.core.EffectLine;
import ewshop.core.EffectLine.Amount;
import ewshop.core.Kind;
import ewshop.core.Ref;
import ewshop.core.Thing;
import ewshop.core.Things;
import ewshop.core.faction.MajorFaction.Status;
import ewshop.core.faction.MajorFaction.Trait;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Pattern;
import java.util.stream.Stream;

/** Reads what a trait of an empire does: one that a faction begins with, or one that a quest gives. */
final class TraitReader {
    /** A line of a trait can name something by its tooltip, a status for example. */
    private static final String STATUSES = """
            WITH tooltip AS MATERIALIZED (
                SELECT path, value ->> '$.mapper' AS mapper FROM derived_fields WHERE field = 'displayText')
            SELECT trait.path AS trait, status.path AS status
            FROM edges named JOIN tooltip trait ON trait.mapper = named.from_path JOIN tooltip status ON status.mapper = named.to_path
            WHERE named.from_category LIKE 'FactionTrait%' AND named.json_pointer LIKE '/LocalizationLines/%/UIMapperReference/%'
              AND named.proof = 'proven' ORDER BY named.id
            """;

    /** A thing can also ask for a trait, or ask that the empire does not have it. */
    private static final String OPENED = """
            SELECT link.to_path AS trait, link.from_path AS thing
            FROM edges link JOIN records thing ON thing.path = link.from_path,
                 json_each(thing.json, '$.' || substr(link.json_pointer, 2, instr(link.json_pointer, 'Prerequisites/') + 11)) asked
            WHERE link.to_category LIKE 'FactionTrait%' AND link.proof = 'proven'
              AND (link.json_pointer LIKE '/FactionTraitPrerequisites/%' OR link.json_pointer LIKE '/InitiatorFactionTraitPrerequisites/%')
              AND asked.value ->> '$.FactionTrait.serializableElementName' = link.to_key AND asked.value ->> '$.Operator' = 0
            """;

    /** The game's own window of an empire. */
    private static final String SHOWN = "empire";
    private static final Pattern NUMBERS = Pattern.compile("^[+-] ?|\\d+(\\.\\d+)?");
    private static final Pattern SIGN = Pattern.compile("^[+-] ?");

    private static final Set<Kind> GIFTS = Set.of(Kind.TECHNOLOGY, Kind.UNIT, Kind.HERO, Kind.DISTRICT, Kind.IMPROVEMENT, Kind.EQUIPMENT);

    private record NamedStatus(String trait, String status) {}

    record Opened(String trait, String thing) {}

    private record Windows(List<String> windows) {}

    private final Catalogue catalogue;
    private final EffectReader effects;
    private final Map<String, Windows> windows;
    private final List<NamedStatus> statuses;
    private final Map<String, List<String>> opened;

    TraitReader(Export export, Catalogue catalogue, EffectReader effects) {
        this.catalogue = catalogue;
        this.effects = effects;
        windows = export.field("traitWindows", Windows.class);
        statuses = export.sql(STATUSES).query(NamedStatus.class).list();
        opened = export.sql(OPENED).query(Opened.class).stream()
                .collect(groupingBy(Opened::trait, mapping(Opened::thing, toList())));
        export.bad().reportIfNone("thing that asks for a trait", opened.values().stream());
    }

    Stream<Opened> whatAsksForThem() {
        return opened.entrySet().stream().flatMap(trait -> trait.getValue().stream().map(thing -> new Opened(trait.getKey(), thing)));
    }

    boolean isShown(String trait) {
        return windows.containsKey(trait) && windows.get(trait).windows.contains(SHOWN);
    }

    /** All that a trait gives, and all that asks for it. */
    List<Ref> opens(String path) {
        Stream<Ref> asking = opened.getOrDefault(path, List.of()).stream().flatMap(thing -> catalogue.listedAt(thing).stream());
        return Stream.concat(gifts(path).stream(), asking).distinct().toList();
    }

    private List<Ref> gifts(String path) {
        return effects.given(path).stream().flatMap(gift -> catalogue.at(gift.target()).stream()).distinct().toList();
    }

    Trait read(String path, Things things) {
        Ref trait = catalogue.page(path);
        List<Ref> gives = gifts(path).stream().filter(gift -> GIFTS.contains(gift.kind())).toList();
        Thing thing = things.find(trait.key()).orElseThrow();
        return new Trait(trait, thing.text(), whatItDoes(path, thing), gives, statuses.stream().filter(one -> one.trait.equals(path))
                .flatMap(one -> catalogue.at(one.status).stream()).filter(named -> named.kind() == Kind.STATUS).distinct()
                .map(status -> new Status(status, things.find(status.key()).orElseThrow().effects())).toList());
    }

    /** The lines of a trait and the effects behind them say the same, so one of them is enough. Of a hidden trait the game says neither. */
    private List<EffectLine> whatItDoes(String path, Thing trait) {
        List<EffectLine> own = EffectLine.underTheirHeadings(trait.effects());
        List<EffectLine> applied = effects.appliedByTrait(path);
        if (isShown(path)) {
            return own.isEmpty() ? applied : own.stream().map(line -> putRight(line, own, applied)).toList();
        }
        return Stream.concat(own.stream(), applied.stream()).map(EffectLine::hiddenByTheGame).toList();
    }

    /** Where every effect behind a line has another number than the line, the line is wrong. Then all effects that no line names belong to it. */
    private static EffectLine putRight(EffectLine line, List<EffectLine> own, List<EffectLine> applied) {
        List<EffectLine> sameWords = applied.stream().filter(effect -> isAbout(line, effect, NUMBERS)).toList();
        if (line.really().isPresent() || sameWords.isEmpty() || sameWords.stream().anyMatch(effect -> isAbout(line, effect, SIGN))) {
            return line;
        }
        String amount = applied.stream().filter(effect -> own.stream().noneMatch(said -> isAbout(said, effect, SIGN)))
                .map(EffectLine::words).collect(joining(", "));
        return line.really(new Amount(Optional.empty(), amount));
    }

    /** A line of a tooltip leaves out where the effect happens when the heading above has said it. */
    private static boolean isAbout(EffectLine line, EffectLine effect, Pattern without) {
        String words = without.matcher(line.words()).replaceAll("");
        return !words.isBlank() && without.matcher(effect.words()).replaceAll("").startsWith(words);
    }
}
