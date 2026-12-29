package ewshop.seo;

import ewshop.application.old.OldQuests;
import ewshop.domain.GameData;
import ewshop.domain.Ref;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.util.UriComponentsBuilder;

/**
 * Sends old links to a quest on to where it opens today. The site has written them as {@code /quests?quest=KEY} and as
 * {@code /quests/KEY/ANSWER/step-2}, with the choices, the open text and the view behind them. Only the quest and the talk are kept.
 */
@Controller
class OldQuestLinks {
    private static final String TALK = "lore";

    private final OldQuests quests;

    @Autowired
    OldQuestLinks(GameData game) {
        this(OldQuests.of(game.quests().quests()));
    }

    OldQuestLinks(OldQuests quests) {
        this.quests = quests;
    }

    /** Not a permanent redirect: a browser would remember it, but the next version of the game can have another answer. */
    @GetMapping(path = {"/quests", "/quests/"}, params = {"quest", "quest!="})
    String openFromTheList(@RequestParam String quest, @RequestParam(defaultValue = "") String mode) {
        return "redirect:" + addressOf(quests.find(quest).map(Ref::key).orElse(quest), mode);
    }

    /** Events have such an address too. The page itself says when there is no quest with this key. */
    @GetMapping("/quests/{key}/{*step}")
    String open(@PathVariable String key, @PathVariable String step, @RequestParam(defaultValue = "") String mode) {
        boolean leadsIntoTheQuest = !step.isEmpty() && !step.equals("/");
        return quests.find(key).map(Ref::key).filter(today -> leadsIntoTheQuest || !today.equals(key))
                .map(today -> "redirect:" + addressOf(today, mode)).orElse("forward:/quests.html");
    }

    static String addressOf(String key, String mode) {
        var address = UriComponentsBuilder.fromPath("/quests/{key}");
        return (mode.equals(TALK) ? address.queryParam("mode", TALK) : address).encode().buildAndExpand(key).toUriString();
    }
}
