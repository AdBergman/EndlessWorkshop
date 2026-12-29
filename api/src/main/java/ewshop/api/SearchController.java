package ewshop.api;

import ewshop.application.search.QuestSearch;
import ewshop.application.search.QuestSearch.Hits;
import ewshop.application.search.Search;
import ewshop.domain.GameData;
import ewshop.domain.quest.EventRow;
import ewshop.domain.quest.QuestRow;
import java.util.List;
import java.util.Set;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
class SearchController {
    /** A question without an end would be the whole game file. */
    private static final int MOST_HITS = 500;

    private final Search search;
    private final QuestSearch questSearch;

    SearchController(GameData game, Search search) {
        this.search = search;
        questSearch = new QuestSearch(game.quests());
    }

    /** @param q the question as it was typed: answers can overtake each other, and the browser has to know which one this is */
    record SearchAnswer(String q, int all, List<Search.Count> kinds, List<Search.Hit> hits) {}

    /** @param kind without a question this is the whole list of these kinds */
    @GetMapping("/api/game/search")
    SearchAnswer search(@RequestParam(defaultValue = "") String q, @RequestParam(defaultValue = "") Set<String> kind,
                        @RequestParam(defaultValue = "0") int from, @RequestParam(defaultValue = "20") int most) {
        Search.Found found = search.find(q, kind, Math.max(from, 0), Math.clamp(most, 0, MOST_HITS));
        return new SearchAnswer(q, found.all(), found.kinds(), found.hits());
    }

    record QuestSearchAnswer(String q, Hits<QuestRow> quests, Hits<EventRow> events) {}

    /** @param faction the key of the one that the player has chosen, if any */
    @GetMapping("/api/game/search/quests")
    QuestSearchAnswer searchInQuests(@RequestParam(defaultValue = "") String q, @RequestParam(defaultValue = "") String faction,
                                     @RequestParam(defaultValue = "20") int most) {
        QuestSearch.Found found = questSearch.find(q, faction, Math.clamp(most, 0, MOST_HITS));
        return new QuestSearchAnswer(q, found.quests(), found.events());
    }
}
