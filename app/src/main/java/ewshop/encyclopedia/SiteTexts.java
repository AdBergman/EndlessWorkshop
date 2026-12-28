package ewshop.encyclopedia;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.joining;
import static java.util.stream.Collectors.toList;

import ewshop.core.GameData;
import ewshop.core.Piece;
import ewshop.core.Ref;
import ewshop.core.Thing;
import ewshop.core.Winning.Condition;
import ewshop.core.Winning.Path;
import ewshop.core.codex.Codex;
import ewshop.core.codex.EffectRow.Group;
import ewshop.core.codex.EffectRow;
import ewshop.core.faction.BuildingRow;
import ewshop.core.faction.HeroRow;
import ewshop.core.faction.MajorFaction.Trait;
import ewshop.core.faction.MajorFaction;
import ewshop.core.faction.MinorFaction;
import ewshop.core.faction.Population;
import ewshop.core.faction.TechnologyRow;
import ewshop.core.faction.UnitRow;
import ewshop.core.quest.Answer;
import ewshop.core.quest.Event.Choice;
import ewshop.core.quest.Event;
import ewshop.core.quest.Outcome;
import ewshop.core.quest.Outcomes;
import ewshop.core.quest.Place;
import ewshop.core.quest.Quest;
import ewshop.core.quest.QuestHeadings;
import ewshop.core.quest.Stop;
import ewshop.core.quest.Task;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.TreeMap;
import java.util.stream.Stream;

/**
 * What the pages of the site that a script draws are about, in words and links. It stands there until the script has drawn the page, and for
 * those whose browser or search engine runs none. It names things and leaves the numbers to the page, which explains them.
 */
record SiteTexts(GameData game, Codex codex, Addresses addresses, Names names, GameWords words) {

    SiteTexts(GameData game, Codex codex, Addresses addresses) {
        this(game, codex, addresses, new Names(addresses), new GameWords(addresses, game.codex().drafts()));
    }

    private static Html head(Html kicker, String name) {
        return Html.tag("header", Html.styled("p", "kicker", kicker), Html.tag("h1", Html.text(name)));
    }

    private Html link(Ref thing) {
        return Html.link(addresses.of(thing), thing.name());
    }

    private Html says(List<Piece> text) {
        return text.isEmpty() ? Html.NOTHING : Html.styled("div", "says", Html.tag("p", words.text(text)));
    }

    Html of(MajorFaction faction) {
        return Html.all(head(Html.link(Section.FACTIONS.address, "Faction"), faction.ref().name()), says(faction.summary()),
                Parts.part("Its own", 0, Parts.pairs(Parts.pair("Traits", names.inOneLine(faction.traits().stream().map(Trait::ref).toList())),
                        Parts.pair("Units", names.inOneLine(units(faction.units()))), Parts.pair("Heroes", names.inOneLine(heroes(faction.heroes()))),
                        Parts.pair("Technologies", names.inOneLine(faction.technologies().stream().map(TechnologyRow::ref).toList())),
                        Parts.pair("Buildings", names.inOneLine(buildings(faction.buildings()))),
                        Parts.pair("Population", names.inOneLine(faction.populations().stream().map(Population::ref).toList())))));
    }

    Html of(MinorFaction faction) {
        List<Ref> traits = faction.alliance().stream().flatMap(alliance -> alliance.traits().stream()).toList();
        return Html.all(head(Html.link(Listing.MINOR_FACTIONS.address(), "Minor faction"), faction.ref().name()), says(faction.introduction()),
                Parts.part("What it brings", 0, Parts.pairs(Parts.pair("Traits", names.inOneLine(traits)),
                        Parts.pair("Units", names.inOneLine(units(faction.units()))), Parts.pair("Heroes", names.inOneLine(heroes(faction.heroes()))),
                        Parts.pair("Buildings", names.inOneLine(buildings(faction.buildings()))),
                        Parts.pair("Population", names.inOneLine(faction.populations().stream().map(Population::ref).toList())),
                        Parts.pair("Quests", names.inOneLine(faction.quests())))));
    }

    private static List<Ref> units(List<UnitRow> rows) {
        return rows.stream().map(UnitRow::ref).toList();
    }

    private static List<Ref> heroes(List<HeroRow> rows) {
        return rows.stream().map(HeroRow::ref).toList();
    }

    private static List<Ref> buildings(List<BuildingRow> rows) {
        return rows.stream().map(BuildingRow::ref).toList();
    }

    Html of(Quest quest) {
        Html kicker = quest.place().map(place -> Html.all(link(place.faction()), Html.text(" · " + stepOf(place))))
                .orElseGet(() -> Html.all(Html.link(Section.QUESTS.address, QuestHeadings.wordFor(quest)),
                        quest.minorFaction().map(faction -> Html.all(Html.text(" · "), link(faction))).orElse(Html.NOTHING)));
        return Html.all(head(kicker, quest.ref().name()), Html.all(quest.answers().stream().map(answer -> answer(answer, quest)).toList()));
    }

    private static String stepOf(Place place) {
        return "Chapter " + place.chapter() + " · Step " + place.step();
    }

    private Html answer(Answer answer, Quest quest) {
        List<Html> objectives = answer.tasks().stream().flatMap(task -> Optional.ofNullable(task.objective()).stream()).distinct().map(words::text).toList();
        List<Outcomes> gives = Stream.concat(answer.gives().stream(), answer.tasks().stream().flatMap(task -> task.gives().stream())).toList();
        Html objective = objectives.isEmpty() ? Html.NOTHING : Html.tag("ul", objectives.stream().map(one -> Html.tag("li", one)).toList());
        // Under a word the objective needs a name of its own, and without a word it is the name of the part.
        return answer.word().map(word -> Html.tag("section", Html.tag("h2", Html.text(word)),
                        Parts.pairs(Parts.pair("Objective", objective), brings(gives), leadsTo(answer, quest))))
                .orElseGet(() -> Html.all(Parts.part("Objective", 0, objective), Parts.pairs(brings(gives), leadsTo(answer, quest))));
    }

    /** The names alone, and that there is more where something has none. */
    private Html brings(List<Outcomes> gives) {
        List<Outcome> shown = gives.stream().flatMap(outcomes -> outcomes.shown().stream()).toList();
        return Html.all(Parts.pair("Gives", named(shown.stream().filter(outcome -> outcome.gain().orElse(true)).toList())),
                Parts.pair("Takes", named(shown.stream().filter(outcome -> !outcome.gain().orElse(true)).toList())));
    }

    private Html named(List<Outcome> outcomes) {
        List<Html> named = new ArrayList<>(List.of(names.inOneLine(outcomes.stream().flatMap(outcome -> outcome.things().stream()).distinct().toList())));
        outcomes.stream().filter(outcome -> outcome.things().isEmpty()).flatMap(outcome -> outcome.names().stream()).distinct().map(Html::text).forEach(named::add);
        if (outcomes.stream().anyMatch(outcome -> outcome.things().isEmpty() && outcome.names().isEmpty())) {
            named.add(Html.text(named.stream().allMatch(Html::isEmpty) ? "What it is stands on the page" : "more"));
        }
        return Html.inOneSentence(named.stream().filter(one -> !one.isEmpty()).toList());
    }

    private Html leadsTo(Answer answer, Quest quest) {
        List<Html> next = answer.tasks().stream().map(Task::leadsTo).flatMap(Optional::stream).distinct()
                .filter(stop -> !stop.quest().equals(quest.ref())).map(this::stop).toList();
        return Parts.pair("Leads to", Html.inOneSentence(next));
    }

    private Html stop(Stop stop) {
        return Html.all(link(stop.quest()), Html.text(stop.place().map(place -> " (chapter " + place.chapter() + ", step " + place.step() + ")").orElse("")));
    }

    Html of(Event event) {
        return Html.all(head(Html.link(Section.QUESTS.address + "?view=events", "Event"), event.ref().name()), Html.all(event.answers().stream().map(this::choice).toList()));
    }

    private Html choice(Choice choice) {
        Html says = choice.says().map(sentence -> Html.tag("p", Html.text(GameWords.readable(sentence)))).orElse(Html.NOTHING);
        String offered = Stream.of(choice.onlyIf().isEmpty() ? "" : "only if " + EntryWords.inOneSentence(choice.onlyIf(), "and"),
                choice.onlyFor().isEmpty() ? "" : "only for " + ForWhom.names(choice.onlyFor()),
                choice.notFor().isEmpty() ? "" : "not for " + ForWhom.names(choice.notFor())).filter(part -> !part.isEmpty()).collect(joining(", "));
        Html when = offered.isEmpty() ? Html.NOTHING : Html.styled("p", "muted", Html.text("Not always offered: " + offered + "."));
        return Html.tag("section", Html.tag("h2", Html.text(choice.word())), says, when, Parts.pairs(brings(List.of(choice.gives()))));
    }

    Html minorFactions() {
        return Html.all(head(Html.link(Section.FACTIONS.address, "Factions"), "Minor factions"), Parts.part("From A to Z", game.minorFactions().size(),
                Parts.rows(game.minorFactions().stream().map(faction -> Parts.row(link(faction.ref()), faction.temper().ref().name(),
                        words.text(faction.introduction()))).toList())));
    }

    Html treaties() {
        return Html.all(head(Html.link(Section.FACTIONS.address, "Factions"), "Treaties"), Parts.part("From A to Z", game.treaties().all().size(),
                Parts.rows(game.treaties().all().stream().map(treaty -> Parts.row(link(treaty.ref()), "", Html.all(
                        treaty.text().map(words::text).orElse(Html.NOTHING), words.effects(treaty.effects(), List.of())))).toList())));
    }

    /** The groups of the game, with the points of each trait. */
    Html customFaction() {
        return Html.all(head(Html.link(Section.FACTIONS.address, "Factions"), "Custom faction"), Html.all(game.customFaction().groups().stream()
                .map(group -> Parts.part(group.faction().map(Ref::name).orElse(group.title()), group.traits().size(), Parts.rows(group.traits().stream()
                        .map(choice -> Parts.row(link(choice.trait().ref()), choice.points() + " points", Html.all(
                                choice.trait().text().map(words::text).orElse(Html.NOTHING), words.effects(choice.trait().effects(), List.of()))))
                        .toList()))).toList()));
    }

    Html events() {
        return Html.all(head(Html.link(Section.QUESTS.address, "Quests"), "Events"), Parts.part("From A to Z", game.quests().events().size(),
                Parts.rows(game.quests().events().stream().map(event -> Parts.row(link(event.ref()), "", Html.text(
                        EntryWords.inOneSentence(event.answers().stream().map(Choice::word).toList(), "or")))).toList())));
    }

    Html wordsOfTheGame() {
        List<Thing> all = new ListPages(game, addresses).thingsIn(Listing.WORDS);
        return Html.all(head(Html.link(Section.CODEX.address, "Codex"), "Words"), Parts.part("From A to Z", all.size(), Parts.rows(all.stream()
                .map(word -> Parts.row(link(word.ref()), "", word.text().map(GameWords::plain).map(SearchResult::firstSentence).map(Html::text)
                        .orElse(Html.NOTHING))).toList())));
    }

    Html abilitiesAndStatuses() {
        Map<Group, List<EffectRow>> groups = EffectRow.all(game, codex).stream().collect(groupingBy(EffectRow::group, TreeMap::new, toList()));
        return Html.all(head(Html.link(Section.CODEX.address, "Codex"), "Abilities and statuses"), Html.all(groups.entrySet().stream()
                .map(group -> Parts.part(titleOf(group.getKey()), group.getValue().size(), Html.styled("ul", "names",
                        Html.all(group.getValue().stream().map(row -> Html.tag("li", link(row.ref()))).toList())))).toList()));
    }

    /** The same as in lists.ts. */
    private static String titleOf(Group group) {
        return switch (group) {
            case BATTLE_STATUS -> "Statuses in battle";
            case UNIT_STATUS -> "Statuses of a Unit on the map";
            case ACTIVE_SKILL -> "Active Skills";
            case PASSIVE_SKILL -> "Passive Skills";
            case RULE_OF_BATTLE -> "Rules of battle";
            case SETTLEMENT_STATUS -> "Statuses of a City or Camp";
            case OTHER_STATUS -> "Other statuses";
        };
    }

    Html winning() {
        var goals = new WinningFacts(game.winning(), names, words);
        Html others = Parts.rows(game.winning().otherWays().stream().map(way -> Parts.row(Html.text(way.name()), "", way.text().map(words::text).orElse(Html.NOTHING)))
                .toList());
        return Html.all(head(Html.link(Section.CODEX.address, "Codex"), "Winning"), Html.all(game.winning().paths().stream().map(path -> pathOf(path, goals)).toList()),
                Parts.part("Other ways", 0, others, anyAsksForInfluence() ? Html.NOTHING
                        : Html.tag("p", Html.text("There is no victory by Influence: none of these ways to win asks for it."))), Parts.part("Deeds", game.winning().deeds().size(), Parts.rows(game.winning().deeds().stream()
                        .map(deed -> Parts.row(Html.text(deed.ref().name()), "", deed.text() == null ? Html.NOTHING : words.text(deed.text()))).toList())));
    }

    /** Many look for a victory by Influence. The page says the same: OtherWays.tsx. */
    private boolean anyAsksForInfluence() {
        return Stream.concat(game.winning().paths().stream().flatMap(path -> path.conditions().stream()).flatMap(goal -> Stream.ofNullable(goal.text())),
                        game.winning().otherWays().stream().flatMap(way -> way.text().stream()))
                .map(GameWords::plain).anyMatch(says -> says.contains("Influence"));
    }

    private Html pathOf(Path path, WinningFacts goals) {
        List<Html> rows = path.conditions().stream().map((Condition goal) -> Parts.row(link(goal.ref()), "", goals.text(goal))).toList();
        return Html.tag("section", Html.tag("h2", link(path.ref())), path.text().map(text -> Html.tag("p", words.text(text))).orElse(Html.NOTHING), Parts.rows(rows));
    }
}
