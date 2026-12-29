package ewshop.gamefile;

import static java.util.stream.Collectors.toMap;

import ewshop.domain.EffectLine;
import ewshop.domain.EffectLine.Change;
import ewshop.domain.EffectLine.How;
import ewshop.domain.Kind;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import ewshop.domain.Thing;
import ewshop.domain.Things;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Stream;

/** Puts together what a tooltip shows of everything that has a page. */
final class ThingReader {
    /** What a trait does to a Hero besides its lines, such as whom he cannot have any more. The sentence stands with the effect of the trait. */
    private static final String SENTENCES = """
            SELECT trait.from_path AS trait, texts.text FROM edges trait
            JOIN derived_fields effect ON effect.path = trait.to_path AND effect.field = 'displayText'
            JOIN texts ON texts.text_key = effect.value ->> '$.description' AND texts.ordinal = 0 AND texts.unfinished = 0
            WHERE trait.from_category = 'HeroTrait_Definition' AND trait.proof = 'proven'
            """;

    private record Sentence(String trait, String text) {}

    private final Catalogue catalogue;
    private final RichText texts;
    private final SourceReader sources;
    private final EffectReader effects;
    private final BadRecords bad;
    private final Levels levels;
    private final Map<String, TargetText> targets;
    private final Map<String, EffectLine> sentences;
    private final StatusNames statuses;

    ThingReader(Export export, Catalogue catalogue, RichText texts, SourceReader sources, EffectReader effects, Levels levels) {
        this.catalogue = catalogue;
        this.texts = texts;
        this.sources = sources;
        this.effects = effects;
        this.levels = levels;
        bad = export.bad();
        targets = export.field("targetText", TargetText.class);
        sentences = export.sql(SENTENCES).query(Sentence.class).stream().flatMap(one -> texts.read(one.text).stream()
                .map(text -> Map.entry(one.trait, new EffectLine(text, false, Optional.empty()).withChange(lossIn(one.text)))))
                .collect(toMap(Map.Entry::getKey, Map.Entry::getValue, (first, _) -> first));
        statuses = new StatusNames(export, catalogue);
        bad.reportIfNone("sentence about what a trait does to a Hero", sentences.values().stream());
    }

    Things read() {
        return Things.of(catalogue.all().stream()
                .flatMap(entry -> bad.leaveOutIfBad(entry.path(), "page", () -> thing(entry)).stream()).toList());
    }

    private Thing thing(Catalogue.Entry entry) {
        return new Thing(entry.ref(), entry.listed(), levelOf(entry), sources.ownerOf(entry.path()), textOf(entry), texts.read(entry.lore()),
                entry.linesRepeat() ? List.of() : linesOf(entry),
                effects.never(entry.path()));
    }

    /**
     * A companion gives the Hero a trait or an ability of its own, and besides that what every companion gives. The file has lines of the
     * effect only for the second. What tells one companion from another stands first.
     */
    private List<EffectLine> linesOf(Catalogue.Entry entry) {
        if (entry.ref().kind() != Kind.PARTNER_EFFECT) {
            return ownLinesOf(entry);
        }
        List<EffectLine> given = effects.given(entry.path()).stream().flatMap(gift -> catalogue.entryAt(gift.target()).stream())
                .flatMap(gift -> ownLinesOf(gift).stream()).toList();
        return Stream.concat(given.stream(), ownLinesOf(entry).stream()).toList();
    }

    private List<EffectLine> ownLinesOf(Catalogue.Entry entry) {
        return Stream.concat(statuses.linkedIn(entry.path(), effects.of(entry.path(), entry.ref().kind())).stream(),
                Stream.ofNullable(sentences.get(entry.path()))).toList();
    }

    /** What nobody can have any more is a loss, though it is no yield. */
    private static Optional<Change> lossIn(String sentence) {
        return sentence.contains(" cannot ") ? Optional.of(new Change(How.TAKES, List.of())) : Optional.empty();
    }

    /** What a deed or a victory asks for has a hole in the game's text. The export has filled it where the number is the same in every game. */
    private Optional<List<Piece>> textOf(Catalogue.Entry entry) {
        return texts.read(entry.description())
                .or(() -> Optional.ofNullable(targets.get(entry.path())).flatMap(target -> texts.read(target.inWords())))
                .or(() -> texts.read(entry.lore()));
    }

    private Optional<Ref> levelOf(Catalogue.Entry entry) {
        String first = levels.first(entry.path());
        return entry.ref().kind() == Kind.DISTRICT && !first.equals(entry.path()) ? catalogue.at(first) : Optional.empty();
    }
}
