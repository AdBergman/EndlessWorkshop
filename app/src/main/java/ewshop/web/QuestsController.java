package ewshop.web;

import static java.util.stream.Collectors.toMap;

import ewshop.core.GameData;
import ewshop.core.quest.Quest;
import java.util.Map;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/game/quests")
class QuestsController {
    private final Map<String, Quest> quests;

    QuestsController(GameData game) {
        quests = game.quests().quests().stream().collect(toMap(quest -> quest.ref().key(), quest -> quest));
    }

    @GetMapping("/{key}")
    Quest quest(@PathVariable String key) {
        return Optional.ofNullable(quests.get(key)).orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "The game data has no quest with this key."));
    }
}
