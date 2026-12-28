package ewshop.atelier;

import ewshop.core.Kind;
import ewshop.core.Piece;
import ewshop.core.Ref;
import ewshop.core.Thing;
import ewshop.core.Things;
import java.util.List;
import java.util.Optional;

/** Puts together what a tooltip shows of everything that has a page. */
final class ThingReader {
    private final Catalogue catalogue;
    private final RichText texts;
    private final SourceReader sources;
    private final EffectReader effects;
    private final BadRecords bad;
    private final Levels levels;

    ThingReader(Export export, Catalogue catalogue, RichText texts, SourceReader sources, EffectReader effects, Levels levels) {
        this.catalogue = catalogue;
        this.texts = texts;
        this.sources = sources;
        this.effects = effects;
        this.levels = levels;
        bad = export.bad();
    }

    Things read() {
        return Things.of(catalogue.all().stream()
                .flatMap(entry -> bad.leaveOutIfBad(entry.path(), "page", () -> thing(entry)).stream()).toList());
    }

    private Thing thing(Catalogue.Entry entry) {
        Optional<List<Piece>> text = texts.read(entry.description()).or(() -> texts.read(entry.lore()));
        return new Thing(entry.ref(), entry.listed(), levelOf(entry), sources.ownerOf(entry.path()), text, texts.read(entry.lore()),
                effects.of(entry.path(), entry.ref().kind()), effects.never(entry.path()));
    }

    private Optional<Ref> levelOf(Catalogue.Entry entry) {
        String first = levels.first(entry.path());
        return entry.ref().kind() == Kind.DISTRICT && !first.equals(entry.path()) ? catalogue.at(first) : Optional.empty();
    }
}
