package ewshop.encyclopedia;

import static java.util.stream.Collectors.toMap;

import ewshop.core.GameData;
import ewshop.core.Heading;
import ewshop.core.OldQuests;
import ewshop.core.PageHead;
import ewshop.core.Ref;
import ewshop.core.codex.Codex;
import ewshop.core.faction.MajorFaction;
import ewshop.core.faction.MinorFaction;
import ewshop.core.quest.Event;
import ewshop.core.quest.Quest;
import ewshop.core.quest.QuestHeadings;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.function.Supplier;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.function.HandlerFunction;
import org.springframework.web.servlet.function.RouterFunction;
import org.springframework.web.servlet.function.ServerRequest;
import org.springframework.web.servlet.function.ServerResponse;

/**
 * Factions, quests, events and seven lists, which a script draws. A search engine reads the html file before the script runs, and not every one
 * runs it. So each of them gets its title, description and address into the file, and beside the place of the script what it is about, in
 * words and links. The browser writes the same title, description and address later: {@code PageSeo.tsx}.
 */
@Component
class SitePages implements RouterFunction<ServerResponse> {
    private static final String EVENTS_ADDRESS = "/quests?view=events";
    /** The same words as in {@code routeSeo.ts}. */
    static final Heading MINOR_FACTIONS = Heading.of("Minor factions and what they give",
            "Every minor faction of Endless Legend 2: how it meets you, what it gives to the empire it joins, and what winning it over costs.");
    static final Heading TREATIES = Heading.of("Treaties, what they cost and do",
            "Every treaty and declaration of Endless Legend 2: what it does, what it costs to propose and to revoke, and when you can use it.");
    static final Heading CUSTOM_FACTION = Heading.of("Custom faction, all traits and points",
            "Every trait for a custom faction in Endless Legend 2: what it does and costs, what it cannot go with, and what an affinity brings.");
    static final Heading EVENTS = Heading.of("Events, every answer and reward",
            "Every event of Endless Legend 2 by what lets it come, with all its answers and what each of them gives and takes.");
    static final Heading WORDS = Heading.of("Words of the game, what each means",
            "Every word that Endless Legend 2 explains, from A to Z, with the first sentence of what the game says about it.");
    static final Heading EFFECTS = Heading.of("Abilities and statuses, what each does",
            "Every ability and status of Endless Legend 2 with its icon: what it does, how long it stays, and who brings it.");
    static final Heading WINNING = Heading.of("Victory conditions, how to win",
            "Every way to win a game of Endless Legend 2, the deeds, and what difficulty and game speed change.");

    /** @param file the html file of the section */
    /** What has a page of its own. An old address of a quest has more behind the key. */
    private enum Listed {
        FACTION("/factions/([^/]+)/?", "factions", "/factions"),
        EVENT("/quests/events/([^/]+)(?:/.*)?", "quests", EVENTS_ADDRESS),
        QUEST("/quests/(?!events/?$)([^/]+)(?:/.*)?", "quests", "/quests");

        final Pattern address;
        final String file;
        final String all;

        Listed(String address, String file, String all) {
            this.address = Pattern.compile(address);
            this.file = file;
            this.all = all;
        }
    }

    private record Page(String file, Heading heading, String address, boolean listed, Html text) {}

    private final Addresses addresses;
    private final SiteTexts texts;
    private final QuestHeadings headings;
    private final Map<String, MajorFaction> majorFactions;
    private final Map<String, MinorFaction> minorFactions;
    private final Map<String, Quest> quests;
    private final Map<String, Event> events;
    private final OldQuests oldQuests;

    SitePages(GameData game, Codex codex, Addresses addresses) {
        this.addresses = addresses;
        texts = new SiteTexts(game, codex, addresses);
        headings = new QuestHeadings(game.quests());
        majorFactions = game.majorFactions().stream().collect(toMap(faction -> faction.ref().key(), faction -> faction));
        minorFactions = game.minorFactions().stream().collect(toMap(faction -> faction.ref().key(), faction -> faction));
        quests = game.quests().quests().stream().collect(toMap(quest -> quest.ref().key(), quest -> quest));
        oldQuests = OldQuests.of(game.quests().quests());
        events = game.quests().events().stream().collect(toMap(event -> event.ref().key(), event -> event));
    }

    /** Every other address stays with who answered it before, also an old one of a quest, which leads on. */
    @Override
    public Optional<HandlerFunction<ServerResponse>> route(ServerRequest request) {
        if (!Encyclopedia.isReading(request)) {
            return Optional.empty();
        }
        for (Listed list : Listed.values()) {
            Matcher address = list.address.matcher(request.path());
            if (address.matches()) {
                return atOneThing(request.path(), list, address.group(1));
            }
        }
        return aList(request).map(found -> asked -> send(asked, found.get()));
    }

    private Optional<HandlerFunction<ServerResponse>> atOneThing(String address, Listed list, String key) {
        Optional<Supplier<Page>> page = oneThing(list, key);
        // Another quest can stand for one of old.
        if (page.isEmpty() && !(list == Listed.QUEST && oldQuests.find(key).isPresent())) {
            return Optional.of(asked -> nothingHere(asked, list));
        }
        boolean endsWithItsKey = address.replaceFirst("/$", "").endsWith("/" + key);
        return page.filter(_ -> endsWithItsKey).map(found -> asked -> send(asked, found.get()));
    }

    private Optional<Supplier<Page>> oneThing(Listed list, String key) {
        return switch (list) {
            case FACTION -> Optional.ofNullable(majorFactions.get(key)).<Supplier<Page>>map(faction -> () -> pageOf(faction))
                    .or(() -> Optional.ofNullable(minorFactions.get(key)).map(faction -> () -> pageOf(faction)));
            case QUEST -> Optional.ofNullable(quests.get(key)).map(quest -> () -> pageOf(quest));
            case EVENT -> Optional.ofNullable(events.get(key)).map(event -> () -> pageOf(event));
        };
    }

    /** The page says the same itself: {@code NotHere.tsx}. */
    private static ServerResponse nothingHere(ServerRequest request, Listed list) {
        String thing = list.name().toLowerCase(Locale.ROOT);
        Html words = Html.all(Html.tag("header", Html.tag("h1", Html.text("No " + thing + " has this address"))),
                Html.styled("p", "way-in", Html.button(list.all, "All " + thing + "s")));
        var head = new PageHead(Heading.titled("No such " + thing), Optional.empty(), Optional.empty(), false, words.code());
        return Encyclopedia.send(request, HttpStatus.NOT_FOUND, head, list.file);
    }

    private Optional<Supplier<Page>> aList(ServerRequest request) {
        String view = request.path().replaceFirst("/$", "") + "?view=" + request.param("view").orElse("");
        boolean namesAnOldQuest = request.param("quest").isPresent();
        return switch (view) {
            case "/factions?view=minor" -> Optional.of(() -> new Page("factions", MINOR_FACTIONS, view, true, texts.minorFactions()));
            case "/factions?view=treaties" -> Optional.of(() -> new Page("factions", TREATIES, view, true, texts.treaties()));
            case "/factions?view=custom" -> Optional.of(() -> new Page("factions", CUSTOM_FACTION, view, true, texts.customFaction()));
            case EVENTS_ADDRESS -> Optional.<Supplier<Page>>of(() -> new Page("quests", EVENTS, view, true, texts.events())).filter(_ -> !namesAnOldQuest);
            case "/codex?view=words" -> Optional.of(() -> new Page("codex", WORDS, view, true, texts.wordsOfTheGame()));
            case "/codex?view=effects" -> Optional.of(() -> new Page("codex", EFFECTS, view, true, texts.abilitiesAndStatuses()));
            case "/codex?view=winning" -> Optional.of(() -> new Page("codex", WINNING, view, true, texts.winning()));
            default -> Optional.empty();
        };
    }

    private Page pageOf(MajorFaction faction) {
        // The same as in FactionEntry.tsx.
        return new Page("factions", Heading.of(faction.ref().name() + " · Faction, how it plays", GameWords.plain(faction.summary())), addressOf(faction.ref()),
                true, texts.of(faction));
    }

    private Page pageOf(MinorFaction faction) {
        return new Page("factions", Heading.of(faction.ref().name() + " · Minor faction", GameWords.plain(faction.introduction())), addressOf(faction.ref()),
                true, texts.of(faction));
    }

    private Page pageOf(Quest quest) {
        return new Page("quests", headings.of(quest), addressOf(quest.ref()), quest.reachable(), texts.of(quest));
    }

    private Page pageOf(Event event) {
        return new Page("quests", headings.of(event), addressOf(event.ref()), true, texts.of(event));
    }

    private String addressOf(Ref thing) {
        return addresses.of(thing);
    }

    private static ServerResponse send(ServerRequest request, Page page) {
        var head = new PageHead(page.heading.title(), Optional.of(page.heading.description()), Optional.of(page.address), page.listed, page.text.code());
        return Encyclopedia.send(request, HttpStatus.OK, head, page.file);
    }
}
