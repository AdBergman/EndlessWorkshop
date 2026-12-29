package ewshop.api;

import static java.util.stream.Collectors.toMap;

import com.fasterxml.jackson.annotation.JsonUnwrapped;
import ewshop.application.codex.Codex;
import ewshop.application.heading.Heading;
import ewshop.application.heading.QuestHeadings;
import ewshop.domain.GameData;
import ewshop.domain.Ref;
import ewshop.domain.quest.Answer;
import ewshop.domain.quest.Quest;
import ewshop.domain.quest.QuestRow;
import ewshop.domain.quest.QuestStory;
import java.util.List;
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
    private final QuestsAnswer index;
    private final Map<String, QuestAnswer> quests;
    private final Map<String, QuestStory> stories;

    QuestsController(GameData game, Codex codex) {
        index = new QuestsAnswer(game.quests().stories().stream().map(StoryLine::of).toList(),
                game.quests().outsideTheStories().stream().map(QuestRow::of).toList());
        var headings = new QuestHeadings(game.quests());
        quests = game.quests().quests().stream().collect(toMap(quest -> quest.ref().key(), quest ->
                new QuestAnswer(ThingWithFiles.of(quest, quest.ref(), codex), headings.of(quest))));
        stories = game.quests().stories().stream().collect(toMap(story -> story.faction().key(), story -> story));
    }

    record QuestAnswer(@JsonUnwrapped ThingWithFiles<Quest> quest, Heading heading) {}

    /** @param others those that belong to no story */
    record QuestsAnswer(List<StoryLine> stories, List<QuestRow> others) {}

    /**
     * The numbers are without the roads after a failure.
     *
     * @param begins what the first step asks, and what that brings
     */
    record StoryLine(Ref faction, int chapters, int quests, int choices, List<Answer> begins) {
        static StoryLine of(QuestStory story) {
            return new StoryLine(story.faction(), story.chapters(), story.quests(), story.choices(), story.steps().getFirst().answers());
        }
    }

    /** The way in: the stories to choose from, and what happens beside them. */
    @GetMapping
    QuestsAnswer quests() {
        return index;
    }

    /** All of one quest. It opens also when no player can reach it any more. */
    @GetMapping("/{key}")
    QuestAnswer quest(@PathVariable String key) {
        return Optional.ofNullable(quests.get(key)).orElseThrow(() -> notFound("quest"));
    }

    /** The map of a story, without the talk. */
    @GetMapping("/stories/{faction}")
    QuestStory story(@PathVariable String faction) {
        return Optional.ofNullable(stories.get(faction)).orElseThrow(() -> notFound("faction with a story"));
    }

    private static ResponseStatusException notFound(String what) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "The game data has no " + what + " with this key.");
    }
}
