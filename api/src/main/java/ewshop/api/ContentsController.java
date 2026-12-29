package ewshop.api;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonInclude.Include;
import ewshop.application.codex.Codex;
import ewshop.application.codex.EffectRow;
import ewshop.application.codex.KindRow;
import ewshop.application.search.Contents;
import ewshop.application.search.Search;
import ewshop.domain.FactionPowers;
import ewshop.domain.GameData;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import ewshop.domain.Thing;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Stream;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
class ContentsController {
    private final Search search;
    private final Codex codex;
    private final Contents contents;
    private final WordsAnswer words;
    private final EffectsAnswer effects;
    private final Map<Ref, List<Ref>> powers;

    ContentsController(GameData game, Search search, Codex codex) {
        this.search = search;
        this.codex = codex;
        contents = Contents.of(game, search);
        powers = FactionPowers.of(game);
        words = new WordsAnswer(ofKind(Set.of("term")).map(term -> game.things().byKey().get(term.key())).sorted(Comparator.comparing(Thing::ref, Ref.BY_NAME))
                .map(term -> new Word(term.ref(), term.text(), saysAll(term.ref()))).toList());
        effects = new EffectsAnswer(EffectRow.all(game, codex));
    }

    private boolean saysAll(Ref word) {
        return codex.find(word.key()).map(KindRow::of).filter(KindRow::saysAll).isPresent();
    }

    record EffectsAnswer(List<EffectRow> effects) {}

    record KindAnswer(List<KindRow> rows) {}

    record WordsAnswer(List<Word> words) {}

    /** @param saysAll its entry has nothing besides the text */
    record Word(Ref ref, Optional<List<Piece>> text, @JsonInclude(Include.NON_DEFAULT) boolean saysAll) {}

    /** The front: what there is, and where to begin. */
    @GetMapping("/api/game/codex")
    Contents contents() {
        return contents;
    }

    /** The list of one kind, or of a few that stand together, by name. It has what the search has of them, and says more about each. */
    @GetMapping("/api/game/codex/rows")
    KindAnswer rows(@RequestParam(defaultValue = "") Set<String> kind) {
        return new KindAnswer(ofKind(kind).flatMap(ref -> codex.find(ref.key()).stream())
                .map(entry -> KindRow.of(entry, powers.getOrDefault(entry.ref(), List.of()))).toList());
    }

    /** As the search has them, so a list is as long as its count: of two that would look the same there is one. */
    private Stream<Ref> ofKind(Set<String> kind) {
        return search.find("", kind, 0, Integer.MAX_VALUE).hits().stream().map(Search.Hit::ref);
    }

    /** All abilities and statuses. */
    @GetMapping("/api/game/effects")
    EffectsAnswer effects() {
        return effects;
    }

    /** All words that the game explains, with everything it says about them. */
    @GetMapping("/api/game/words")
    WordsAnswer words() {
        return words;
    }
}
