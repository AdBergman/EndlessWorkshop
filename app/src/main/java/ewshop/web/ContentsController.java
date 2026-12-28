package ewshop.web;

import ewshop.core.GameData;
import ewshop.core.Kind;
import ewshop.core.Piece;
import ewshop.core.Ref;
import ewshop.core.Thing;
import ewshop.core.codex.Codex;
import ewshop.core.codex.EffectRow;
import ewshop.core.search.Contents;
import ewshop.core.search.Search;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class ContentsController {
    private final Contents contents;
    private final WordsAnswer words;
    private final EffectsAnswer effects;

    ContentsController(GameData game, Search search, Codex codex) {
        contents = Contents.of(game, search);
        words = new WordsAnswer(game.things().byKey().values().stream().filter(thing -> thing.listed() && thing.ref().kind() == Kind.TERM)
                .sorted(Comparator.comparing(Thing::ref, Ref.BY_NAME)).map(term -> new Word(term.ref(), term.text())).toList());
        effects = new EffectsAnswer(EffectRow.all(game, codex));
    }

    record EffectsAnswer(List<EffectRow> effects) {}

    record WordsAnswer(List<Word> words) {}

    record Word(Ref ref, Optional<List<Piece>> text) {}

    /** The front: what there is, and where to begin. */
    @GetMapping("/api/game/codex")
    Contents contents() {
        return contents;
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
