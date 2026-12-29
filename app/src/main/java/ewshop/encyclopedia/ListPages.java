package ewshop.encyclopedia;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.toList;

import ewshop.core.GameData;
import ewshop.core.Heading;
import ewshop.core.Kind;
import ewshop.core.OldThings;
import ewshop.core.PageHead;
import ewshop.core.Ref;
import ewshop.core.Thing;
import ewshop.core.quest.Quest;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.TreeMap;
import java.util.stream.Stream;
import org.springframework.stereotype.Component;

/** All names of a kind from A to Z, and the front with all kinds. A search engine finds every page of the encyclopedia through them. */
@Component
class ListPages {
    private final GameData game;
    private final Addresses addresses;

    ListPages(GameData game, Addresses addresses) {
        this.game = game;
        this.addresses = addresses;
    }

    /** What a player can meet or get, by name. */
    List<Thing> thingsIn(Listing listing) {
        return game.things().byKey().values().stream().filter(thing -> thing.listed() && thing.levelOf().isEmpty())
                .filter(thing -> listing.kinds.contains(thing.ref().kind()))
                .sorted((one, other) -> Ref.BY_NAME.compare(one.ref(), other.ref())).toList();
    }

    PageHead front() {
        List<Html> lists = Stream.of(Listing.values()).sorted((one, other) -> one.title.compareTo(other.title))
                .map(listing -> Html.tag("li", Html.link(listing.address(), listing.title), Html.text(" "),
                        Html.tag("small", Html.text(String.valueOf(countOf(listing)))))).toList();
        Html content = Html.all(Html.tag("header", Html.styled("p", "kicker", Html.text(Heading.GAME)), Html.tag("h1", Html.text("Encyclopedia"))),
                wayIn(Section.CODEX.address, Section.CODEX),
                Html.styled("div", "says", Html.tag("p", Html.text("Everything in the game by its name. Each has a page that says what it does."))),
                Html.styled("ul", "names", Html.all(lists)));
        return new PageHead(Heading.titled("Encyclopedia, everything by name"),
                Optional.of("Everything in " + Heading.GAME + " by name: units, heroes, technologies, abilities, statuses, traits, words and more."),
                Optional.of(Addresses.ENCYCLOPEDIA), true, content.code());
    }

    /** Where the link leads to a list of the site, that one counts. */
    private long countOf(Listing listing) {
        return switch (listing) {
            case FACTIONS_OF_PLAYERS -> game.majorFactions().size();
            case MINOR_FACTIONS -> game.minorFactions().size();
            case QUESTS_OF_THE_GAME -> game.quests().quests().stream().filter(Quest::reachable).count();
            default -> thingsIn(listing).size();
        };
    }

    PageHead of(Listing listing) {
        List<Thing> things = thingsIn(listing);
        Map<String, List<Thing>> byLetter = things.stream().collect(groupingBy(ListPages::letterOf, TreeMap::new, toList()));
        String title = listing.title + " from A to Z";
        Html letters = Html.navigation("letters", "Letters", byLetter.keySet().stream().map(letter -> Html.link("#" + placeOf(letter), letter)).toArray(Html[]::new));
        Html names = Html.all(byLetter.entrySet().stream().map(letter -> Html.place("section", placeOf(letter.getKey()),
                Html.tag("h2", Html.text(letter.getKey())), Html.styled("ul", "names", Html.all(letter.getValue().stream().map(this::name).toList())))).toList());
        Html content = Html.all(Html.tag("header", Html.styled("p", "kicker", Html.link(Addresses.ENCYCLOPEDIA, "Encyclopedia")),
                        Html.tag("h1", Html.text(title))),
                wayIn(listing.onTheSite, listing.section), letters, names);
        String description = "All %d %s of %s by name.".formatted(things.size(), listing.title.toLowerCase(Locale.ROOT), Heading.GAME);
        return new PageHead(Heading.titled(title), Optional.of(description), Optional.of(listing.address()), true, content.code());
    }

    private static Html wayIn(String address, Section section) {
        return Html.styled("p", "way-in", Html.button(address, section.toAll()));
    }

    private Html name(Thing thing) {
        Html name = Html.link(addresses.of(thing.ref()), thing.ref().name());
        Optional<String> about = thing.ref().kind() == Kind.TERM ? thing.text().map(GameWords::plain).map(SearchResult::firstSentence)
                : thing.faction().map(Ref::name);
        return Html.tag("li", name, about.map(words -> Html.all(Html.text(" "), Html.tag("small", Html.text(words)))).orElse(Html.NOTHING));
    }

    /** "E" for "Élan", and one place for all that begin with a number or a sign. */
    private static String letterOf(Thing thing) {
        String name = OldThings.inAddress(thing.ref().name());
        return !name.isEmpty() && Character.isLetter(name.charAt(0)) ? name.substring(0, 1).toUpperCase(Locale.ROOT) : "0–9";
    }

    private static String placeOf(String letter) {
        return letter.length() == 1 ? letter.toLowerCase(Locale.ROOT) : "numbers";
    }
}
