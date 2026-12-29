package ewshop.web;

import static java.util.stream.Collectors.toMap;

import ewshop.application.heading.Heading;
import ewshop.application.heading.QuestHeadings;
import ewshop.application.old.OldQuests;
import ewshop.domain.GameData;
import ewshop.domain.Ref;
import ewshop.domain.quest.Event;
import ewshop.domain.quest.Quest;
import ewshop.domain.quest.Quests;
import jakarta.servlet.http.HttpServletRequest;
import java.util.Map;
import java.util.Optional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.servlet.ModelAndView;
import org.springframework.web.util.UriComponentsBuilder;

/**
 * Every quest and event with a head of its own, and old links to a quest, which lead on to where it opens today. The site has written them as
 * {@code /quests?quest=KEY} and as {@code /quests/KEY/ANSWER/step-2}, with the choices, the open text and the view behind them. Only the quest
 * and the talk are kept.
 */
@Controller
class QuestPages {
    private static final String FILE = "quests";
    private static final String TALK = "lore";

    private final Map<String, Quest> quests;
    private final Map<String, Event> events;
    private final QuestHeadings headings;
    private final OldQuests old;

    @Autowired
    QuestPages(GameData game) {
        this(game.quests(), OldQuests.of(game.quests().quests()));
    }

    QuestPages(Quests all, OldQuests old) {
        this.old = old;
        quests = old.quests();
        events = all.events().stream().collect(toMap(event -> event.ref().key(), event -> event));
        headings = new QuestHeadings(all);
    }

    /** Not a permanent redirect: a browser would remember it, but the next version of the game can have another answer. */
    @GetMapping(path = {"/quests", "/quests/"}, params = {"quest", "quest!="})
    String openFromTheList(@RequestParam String quest, @RequestParam(defaultValue = "") String mode) {
        return "redirect:" + addressOf(old.find(quest).map(Ref::key).orElse(quest), mode);
    }

    @GetMapping({"/quests/events", "/quests/events/"})
    String withoutAName() {
        return "forward:/quests.html";
    }

    @GetMapping("/quests/events/{key}/{*rest}")
    ModelAndView event(@PathVariable String key, HttpServletRequest request) {
        return Optional.ofNullable(events.get(key))
                .map(event -> PageHead.of(headings.of(event), Addresses.address("/quests/events/{key}", key)).in(FILE, request))
                .orElseGet(() -> PageHead.nothingHere("No such event", FILE, request));
    }

    /** One that no player can reach keeps its page, but no search should find it. */
    @GetMapping("/quests/{key}/{*step}")
    ModelAndView quest(@PathVariable String key, @PathVariable String step, @RequestParam(defaultValue = "") String mode, HttpServletRequest request) {
        boolean leadsIntoTheQuest = !step.isEmpty() && !step.equals("/");
        Quest quest = quests.get(key);
        if (quest != null && !leadsIntoTheQuest) {
            Heading heading = headings.of(quest);
            return new PageHead(heading.title(), Optional.of(heading.description()), Optional.of(addressOf(key, "")), quest.reachable()).in(FILE, request);
        }
        return old.find(key).map(today -> new ModelAndView("redirect:" + addressOf(today.key(), mode)))
                .orElseGet(() -> PageHead.nothingHere("No such quest", FILE, request));
    }

    private static String addressOf(String key, String mode) {
        var address = UriComponentsBuilder.fromPath("/quests/{key}");
        return (mode.equals(TALK) ? address.queryParam("mode", TALK) : address).encode().buildAndExpand(key).toUriString();
    }
}
