package ewshop.seo;

import ewshop.application.heading.Heading;
import ewshop.application.heading.KindNames;
import ewshop.application.old.OldAddress;
import ewshop.application.old.OldAddress.Lost;
import ewshop.application.search.Search;
import ewshop.domain.GameData;
import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.domain.quest.Quest;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.springframework.stereotype.Component;

/** What a visitor reads where nothing stands any more, or never did. The best way on stands first. */
@Component
class MissingPages {
    private final GameData game;
    private final Addresses addresses;
    private final Search search;

    MissingPages(GameData game, Addresses addresses, Search search) {
        this.game = game;
        this.addresses = addresses;
        this.search = search;
    }

    /** @param list the word for its kind in the address */
    PageHead gone(OldAddress old, String list) {
        return old.lost().map(lost -> gone(lost, Listing.of(list).orElseThrow())).orElseGet(() ->
                page("Page gone", "This page is gone", "It showed an entry from the files of the game that we do not show any more.", toAll(Section.CODEX)));
    }

    private PageHead gone(Lost lost, Listing list) {
        String heading = lost.name() + " has no page any more";
        String thisOne = "This " + KindNames.of(list.kinds.iterator().next()).one();
        Html others = Html.button(list.onTheSite, list.section.toAll());
        Optional<Ref> goal = lost.goal().flatMap(addresses::find);
        return switch (lost.why()) {
            case HIDDEN -> page("Page gone", heading, SearchResult.version(game) + ", hides it, and we know no way to get it.", others);
            case IN_A_QUEST -> page("Page gone", heading, thisOne + " belongs to a quest"
                    + goal.flatMap(this::factionOf).map(faction -> " of the " + faction.name()).orElse("") + ".", button(goal, "Open the quest \"%s\""), others);
            case IN_FORTRESSES -> page("Page gone", heading, thisOne + " is an enemy in Fortresses.", button(goal, "Open \"%s\""), others);
            case STILL_IN_THE_GAME -> page("Page gone", heading, "The name is still in " + SearchResult.version(game) + ".", others);
        };
    }

    private Optional<Ref> factionOf(Ref quest) {
        return game.quests().quests().stream().filter(one -> one.ref().equals(quest)).findFirst().map(Quest::factions).stream().flatMap(List::stream)
                .filter(owner -> owner.kind() == Kind.MAJOR_FACTION).findFirst();
    }

    private Html button(Optional<Ref> goal, String words) {
        return goal.map(thing -> Html.button(addresses.of(thing), words.formatted(thing.name()))).orElse(Html.NOTHING);
    }

    /** @param name what the address seems to be about. A button searches for it, if that finds something */
    PageHead neverThere(Optional<String> name) {
        Html known = name.filter(words -> search.find(words, Set.of(), 0, 1).all() > 0).map(MissingPages::searchFor).orElse(Html.NOTHING);
        return page("Page not found", "Page not found", "Check the address, or search.", known, toAll(Section.CODEX));
    }

    private static Html searchFor(String words) {
        return Html.button(Section.CODEX.address + "?q=" + URLEncoder.encode(words, StandardCharsets.UTF_8), "Search for \"" + words + "\"");
    }

    private static Html toAll(Section section) {
        return Html.button(section.address, section.toAll());
    }

    private static PageHead page(String title, String heading, String text, Html... buttons) {
        Html content = Html.all(Html.tag("header", Html.tag("h1", Html.text(heading))), Html.styled("div", "says", Html.tag("p", Html.text(text))),
                Html.styled("div", "way-in", buttons));
        return new PageHead(Heading.titled(title), Optional.empty(), Optional.empty(), false, content.code());
    }
}
