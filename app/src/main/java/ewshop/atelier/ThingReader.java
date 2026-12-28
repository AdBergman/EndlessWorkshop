package ewshop.atelier;

import static java.util.stream.Collectors.toMap;

import ewshop.core.Kind;
import ewshop.core.Piece;
import ewshop.core.Ref;
import ewshop.core.Thing;
import ewshop.core.Things;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/** Puts together what a tooltip shows of everything that has a page. */
final class ThingReader {
    private final Catalogue catalogue;
    private final RichText texts;
    private final SourceReader sources;
    private final EffectReader effects;
    private final BadRecords bad;
    /** From each level to the one below it. */
    private final Map<String, String> levelBelow;

    ThingReader(Export export, Catalogue catalogue, RichText texts, SourceReader sources, EffectReader effects) {
        this.catalogue = catalogue;
        this.texts = texts;
        this.sources = sources;
        this.effects = effects;
        bad = export.bad();
        levelBelow = export.links("levelUp").entrySet().stream().filter(level -> level.getValue().containsKey("$.next"))
                .collect(toMap(level -> level.getValue().get("$.next"), Map.Entry::getKey, (first, _) -> first));
    }

    Things read() {
        return Things.of(catalogue.all().stream()
                .flatMap(entry -> bad.leaveOutIfBad(entry.path(), "page", () -> thing(entry)).stream()).toList());
    }

    private Thing thing(Catalogue.Entry entry) {
        Optional<List<Piece>> text = texts.read(entry.description()).or(() -> texts.read(entry.lore()));
        return new Thing(entry.ref(), entry.listed(), levelOf(entry), sources.ownerOf(entry.path()), text,
                effects.of(entry.path(), entry.ref().kind()));
    }

    private Optional<Ref> levelOf(Catalogue.Entry entry) {
        String first = entry.path();
        while (levelBelow.containsKey(first)) {
            first = levelBelow.get(first);
        }
        return entry.ref().kind() == Kind.DISTRICT && !first.equals(entry.path()) ? catalogue.at(first) : Optional.empty();
    }
}
