package ewshop.application.search;

import static java.util.Comparator.comparing;

import ewshop.application.search.Search.Count;
import ewshop.domain.GameData;
import ewshop.domain.Kind;
import ewshop.domain.Thing;
import ewshop.domain.codex.Status;
import ewshop.domain.quest.QuestStory;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * What stands at the front of the Codex.
 *
 * @param kinds how many rows the list of each kind has, also where it stands on another page
 */
public record Contents(List<Count> kinds) {
    /** For the file they are abilities. A player looks for them by this word, which the game has for them. */
    private static final String ACTIVE_SKILLS = "activeSkill";

    public static Contents of(GameData game, Search search) {
        Map<Kind, Integer> elsewhere = onOtherPages(game);
        var kinds = new ArrayList<>(elsewhere.entrySet().stream().map(kind -> new Count(kind.getKey().toString(), kind.getValue())).toList());
        Set<String> here = Stream.concat(Arrays.stream(Kind.values()).filter(kind -> !elsewhere.containsKey(kind)).map(Kind::toString),
                Stream.of(Search.PUBLIC_OPINION)).collect(Collectors.toSet());
        search.find("", here, 0, 0).kinds().stream().filter(kind -> here.contains(kind.kind())).forEach(kinds::add);
        kinds.add(new Count(ACTIVE_SKILLS, (int) listed(game).filter(thing -> game.codex().actives().containsKey(thing.ref())).count()));
        return new Contents(kinds.stream().sorted(comparing(Count::kind)).toList());
    }

    /** These have pages of their own, or in the Codex a list with more than names. */
    private static Map<Kind, Integer> onOtherPages(GameData game) {
        var rows = new EnumMap<Kind, Integer>(Kind.class);
        rows.put(Kind.MAJOR_FACTION, game.majorFactions().size());
        rows.put(Kind.MINOR_FACTION, game.minorFactions().size());
        rows.put(Kind.TREATY, game.treaties().all().size());
        rows.put(Kind.UNIT, game.units().units().size());
        rows.put(Kind.HERO, game.heroes().heroes().size());
        rows.put(Kind.HERO_SKILL, game.heroes().skills().size());
        rows.put(Kind.EQUIPMENT, game.equipment().items().size());
        rows.put(Kind.TECHNOLOGY, game.technologies().technologies().size());
        rows.put(Kind.RESOURCE, game.cities().resources().size());
        game.cities().buildings().stream().filter(building -> !building.sharesTheRowOfTheCommonOne()).forEach(building -> rows.merge(building.ref().kind(), 1, Integer::sum));
        rows.put(Kind.QUEST, game.quests().stories().stream().mapToInt(QuestStory::quests).sum() + game.quests().outsideTheStories().size());
        rows.put(Kind.NARRATIVE_EVENT, game.quests().events().size());
        rows.put(Kind.ABILITY, (int) listed(game).filter(thing -> thing.ref().kind() == Kind.ABILITY).count());
        rows.put(Kind.STATUS, (int) listed(game).filter(thing -> thing.ref().kind() == Kind.STATUS && !isAnOpinion(thing, game)).count());
        return rows;
    }

    private static boolean isAnOpinion(Thing status, GameData game) {
        return Optional.ofNullable(game.codex().statuses().get(status.ref())).filter(one -> one.on() == Status.On.PUBLIC_OPINION).isPresent();
    }

    private static Stream<Thing> listed(GameData game) {
        return game.things().byKey().values().stream().filter(Thing::listed);
    }
}
