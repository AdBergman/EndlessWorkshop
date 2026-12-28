package ewshop.core.search;

import static java.util.Comparator.comparing;
import static java.util.Comparator.reverseOrder;
import static java.util.stream.Collectors.counting;
import static java.util.stream.Collectors.groupingBy;

import ewshop.core.GameData;
import ewshop.core.Kind;
import ewshop.core.Piece;
import ewshop.core.Ref;
import ewshop.core.Thing;
import ewshop.core.codex.Status;
import ewshop.core.quest.QuestStory;
import ewshop.core.search.Search.Count;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * What stands at the front of the Codex.
 *
 * @param kinds     how many rows the list of each kind has, also where it stands on another page
 * @param startWith the words that the texts of the game explain most often, for somebody without a question
 */
public record Contents(List<Count> kinds, List<Ref> startWith) {
    private static final int WORDS = 13;

    public static Contents of(GameData game, Search search) {
        Map<Kind, Integer> elsewhere = onOtherPages(game);
        var kinds = new ArrayList<>(elsewhere.entrySet().stream().map(kind -> new Count(kind.getKey().toString(), kind.getValue())).toList());
        Set<String> here = Stream.concat(Arrays.stream(Kind.values()).filter(kind -> !elsewhere.containsKey(kind)).map(Kind::toString),
                Stream.of(Search.PUBLIC_OPINION)).collect(Collectors.toSet());
        search.find("", here, 0, 0).kinds().stream().filter(kind -> here.contains(kind.kind())).forEach(kinds::add);
        return new Contents(kinds.stream().sorted(comparing(Count::kind)).toList(), wordsToStartWith(game));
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
        return game.codex().statuses().get(status.ref()).on() == Status.On.PUBLIC_OPINION;
    }

    private static List<Ref> wordsToStartWith(GameData game) {
        return listed(game).flatMap(Contents::wordsIn).collect(groupingBy(word -> word, counting())).entrySet().stream()
                .sorted(Map.Entry.<Ref, Long>comparingByValue(reverseOrder()).thenComparing(Map.Entry::getKey, Ref.BY_NAME))
                .limit(WORDS).map(Map.Entry::getKey).toList();
    }

    /** Each once, however often the text has it. */
    private static Stream<Ref> wordsIn(Thing thing) {
        return thing.text().stream().flatMap(List::stream).map(Piece::link).flatMap(link -> link.stream())
                .filter(link -> link.kind() == Kind.TERM && !link.equals(thing.ref())).distinct();
    }

    private static Stream<Thing> listed(GameData game) {
        return game.things().byKey().values().stream().filter(Thing::listed);
    }
}
