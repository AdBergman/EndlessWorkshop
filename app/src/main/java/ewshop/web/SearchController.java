package ewshop.web;

import ewshop.core.GameData;
import ewshop.core.Ref;
import ewshop.core.quest.EventRow;
import ewshop.core.quest.QuestRow;
import ewshop.core.search.QuestSearch;
import ewshop.core.search.QuestSearch.Hits;
import ewshop.core.search.Search;
import java.util.List;
import java.util.Set;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
class SearchController {
    private final Search search;
    private final QuestSearch questSearch;
    private final Set<Ref> notInTheStandardGame;

    SearchController(GameData game) {
        search = new Search(game.things(), game.units().units(), game.quests());
        questSearch = new QuestSearch(game.quests());
        notInTheStandardGame = game.codex().notInTheStandardGame();
    }

    /** @param q the question as it was typed: answers can overtake each other, and the browser has to know which one this is */
    record SearchAnswer(String q, List<Search.Hit> hits) {}

    @GetMapping("/api/game/search")
    SearchAnswer search(@RequestParam(defaultValue = "") String q) {
        // Their pages cannot say that yet, and Winning has only those of the standard game.
        return new SearchAnswer(q, search.find(q).stream().filter(hit -> !notInTheStandardGame.contains(hit.ref())).toList());
    }

    record QuestSearchAnswer(String q, Hits<QuestRow> quests, Hits<EventRow> events) {}

    /** @param faction the key of the one that the player has chosen, if any */
    @GetMapping("/api/game/search/quests")
    QuestSearchAnswer searchInQuests(@RequestParam(defaultValue = "") String q, @RequestParam(defaultValue = "") String faction) {
        QuestSearch.Found found = questSearch.find(q, faction);
        return new QuestSearchAnswer(q, found.quests(), found.events());
    }
}
