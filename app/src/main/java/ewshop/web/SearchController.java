package ewshop.web;

import ewshop.core.GameData;
import ewshop.core.search.Search;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
class SearchController {
    private final Search search;

    SearchController(GameData game) {
        this.search = new Search(game.things(), game.units().units());
    }

    /** @param q the question as it was typed: answers can overtake each other, and the browser has to know which one this is */
    record SearchAnswer(String q, List<Search.Hit> hits) {}

    @GetMapping("/api/game/search")
    SearchAnswer search(@RequestParam(defaultValue = "") String q) {
        return new SearchAnswer(q, search.find(q));
    }
}
