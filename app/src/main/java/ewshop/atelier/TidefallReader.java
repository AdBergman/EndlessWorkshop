package ewshop.atelier;

import static java.util.Comparator.comparing;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.toList;
import static java.util.stream.Collectors.toMap;

import ewshop.core.EffectLine;
import ewshop.core.Gift;
import ewshop.core.HeroRules;
import ewshop.core.HeroRules.Draft;
import ewshop.core.Kind;
import ewshop.core.Ref;
import ewshop.core.Thing;
import ewshop.core.Things;
import ewshop.core.Winning.Deed;
import ewshop.core.Winning.MapType;
import ewshop.core.Winning.Reckoning;
import ewshop.core.Winning.Turns;
import ewshop.core.faction.WinningOver;
import ewshop.core.faction.WinningOver.Slots;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** Reads when the Tidefalls come, and what follows them on the way to a victory: the deeds, and the event that asks for a path. */
final class TidefallReader {
    /** The game finds the name of a map type by the option and its value. A type that is only drawn at the start has no Tidefalls here. */
    private static final String MAPS = """
            SELECT name.text AS map, rate.value ->> '$.RecessTurn.x' AS first, rate.value ->> '$.RecessTurn.y' AS last
            FROM records option
            JOIN json_each(option.json, '$.States') type
            LEFT JOIN texts name ON name.text_key = '%' || option.key || (type.value ->> '$.Value') || 'Title' AND name.ordinal = 0
            LEFT JOIN json_each(type.value, '$.KeyValuePairs') pair ON pair.value ->> '$.Key' = 'SelectedRecessSetting'
            LEFT JOIN records rule ON rule.category = 'RecessDefinitionCollection' AND rule.key = pair.value ->> '$.Value'
            LEFT JOIN json_each(rule.json, '$.RecessRates') rate
            WHERE option.path = 'GameOptionDefinition/GameOption_MapArchetype.json'
            ORDER BY type.value ->> '$.Value' = option.json ->> '$.Default' DESC, type.key, rate.key
            """;

    /** The event opens no window of its own, so it has no page, only a name. */
    private static final String RECKONING = """
            SELECT names.title AS name, reached.value ->> '$.value' AS tidefall
            FROM derived_fields event, json_each(event.value, '$.answers') answer, json_each(answer.value, '$.effects') effect
            JOIN names ON names.path = event.path AND names.visibility = 'public'
            JOIN json_each(event.value, '$.trigger.onlyIf.conditions') reached ON reached.value ->> '$.property' = 'RecessCount'
                AND reached.value ->> '$.comparison' = 'atLeast' AND reached.value ->> '$.value' IS NOT NULL
            WHERE event.field = 'narrativeEvent' AND effect.value ->> '$.effect' = 'SimulationEventEffect_AskToSelectVictoryPath'
            """;

    /** The choice of a path gives those on the same path one opinion, and, by the reverse rule, all the others another one. */
    private static final String OPINIONS = """
            SELECT node.value ->> '$.Data' = 'false' AS same_path, status.to_path AS status
            FROM records event, json_each(event.json, '$.serializationData.SerializationNodes') node
            JOIN derived_links status ON status.path = event.path AND status.field = 'gives' AND status.place = '$[0].effects[0].records[0].key'
            WHERE event.category = 'PublicOpinionEffectEventDefinition' AND node.value ->> '$.Name' = 'ReverseRule'
            """;

    private static final String DEEDS = """
            SELECT deed.path, deed.json ->> '$.RecessIndex' AS tidefall
            FROM records deed JOIN derived_fields kind ON kind.path = deed.path AND kind.field = 'recordKind'
            WHERE kind.value ->> '$.kind' = 'deed'
            """;

    private record Rate(@Nullable String map, @Nullable Integer first, @Nullable Integer last) {}

    private record Asking(@Nullable String name, int tidefall) {}

    private record Opinion(boolean samePath, String status) {}

    private record Time(String path, @Nullable Integer tidefall) {}

    private final Export export;
    private final Catalogue catalogue;
    private final RichText texts;
    private final BadRecords bad;

    TidefallReader(Export export, Catalogue catalogue, RichText texts) {
        export.needs("narrativeEvent", "gives", "recordKind");
        this.export = export;
        this.catalogue = catalogue;
        this.texts = texts;
        bad = export.bad();
    }

    List<MapType> maps() {
        Map<String, List<Rate>> byMap = export.sql(MAPS).query(Rate.class).stream().filter(rate -> rate.map != null)
                .collect(groupingBy(Rate::map, LinkedHashMap::new, toList()));
        bad.reportIfNone("turn of a Tidefall", byMap.values().stream().flatMap(List::stream).filter(rate -> rate.first != null));
        return byMap.entrySet().stream().map(map -> new MapType(map.getKey(), turns(map.getValue()))).toList();
    }

    private static @Nullable List<Turns> turns(List<Rate> rates) {
        return rates.stream().anyMatch(rate -> rate.first == null || rate.last == null) ? null
                : rates.stream().map(rate -> new Turns(rate.first, rate.last)).toList();
    }

    @Nullable Reckoning reckoning(Things things) {
        Map<Boolean, List<EffectLine>> opinions = export.sql(OPINIONS).query(Opinion.class).stream().collect(toMap(Opinion::samePath,
                opinion -> catalogue.at(opinion.status).flatMap(status -> things.find(status.key())).map(Thing::effects).orElse(List.of())));
        List<EffectLine> samePath = opinions.getOrDefault(true, List.of());
        List<EffectLine> anotherPath = opinions.getOrDefault(false, List.of());
        List<Reckoning> asking = export.sql(RECKONING).query(Asking.class).stream().flatMap(event -> texts.plain(event.name).stream()
                .map(name -> new Reckoning(name, event.tidefall, samePath, anotherPath))).toList();
        bad.reportIfNone("event that asks for a victory path", asking.stream());
        bad.reportIfNone("opinion about an empire on the same victory path", samePath.stream());
        bad.reportIfNone("opinion about an empire on another victory path", anotherPath.stream());
        return asking.stream().findFirst().orElse(null);
    }

    List<Deed> deeds(Things things, HeroRules heroes, WinningOver winningOver) {
        return export.sql(DEEDS).query(Time.class).stream().filter(deed -> catalogue.listedAt(deed.path).isPresent())
                .flatMap(deed -> bad.leaveOutIfBad(deed.path, "deed", () ->
                        deed(things.find(catalogue.page(deed.path).key()).orElseThrow(), deed.tidefall, heroes, winningOver)).stream())
                .sorted(comparing(Deed::tidefall).thenComparing(Deed::ref, Ref.BY_NAME)).toList();
    }

    /** What is no effect stands in the rules for minor factions and for heroes already. */
    private Deed deed(Thing deed, int tidefall, HeroRules heroes, WinningOver winningOver) {
        Optional<Integer> slots = winningOver.protectorateSlots().stream().filter(one -> one.by().filter(deed.ref()::equals).isPresent())
                .map(Slots::amount).findFirst();
        Optional<Gift.Heroes> draft = Stream.ofNullable(heroes.drafts()).flatMap(List::stream).filter(one -> one.by().equals(deed.ref()))
                .map(Draft::heroes).findFirst();
        if (deed.text().isEmpty() || deed.effects().isEmpty() && slots.isEmpty() && draft.isEmpty()) {
            bad.report("The file does not say what " + deed.ref().key() + " asks for, or what it gives.");
        }
        return new Deed(deed.ref(), deed.text().orElse(null), tidefall, deed.effects(), slots, draft);
    }
}
