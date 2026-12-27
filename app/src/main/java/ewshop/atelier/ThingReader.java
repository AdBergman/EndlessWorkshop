package ewshop.atelier;

import ewshop.core.Piece;
import ewshop.core.Thing;
import ewshop.core.Things;
import java.util.List;
import java.util.Optional;

/** Puts together what a tooltip shows of everything that has a page. */
final class ThingReader {
    private final Catalogue catalogue;
    private final RichText texts;
    private final Factions factions;
    private final EffectReader effects;
    private final BadRecords bad;

    ThingReader(Catalogue catalogue, RichText texts, Factions factions, EffectReader effects, BadRecords bad) {
        this.catalogue = catalogue;
        this.texts = texts;
        this.factions = factions;
        this.effects = effects;
        this.bad = bad;
    }

    Things read() {
        return Things.of(catalogue.all().stream()
                .flatMap(entry -> bad.leaveOutIfBad(entry.path(), "page", () -> thing(entry)).stream()).toList());
    }

    private Thing thing(Catalogue.Entry entry) {
        Optional<List<Piece>> text = texts.read(entry.description()).or(() -> texts.read(entry.lore()));
        return new Thing(entry.ref(), entry.listed(), factions.ownerOf(entry.path()), text, effects.of(entry.path(), entry.ref().kind()));
    }
}
