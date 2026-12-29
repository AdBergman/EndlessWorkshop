package ewshop.application.old;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toList;

import ewshop.domain.GameData;
import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.domain.faction.MajorFaction;
import ewshop.domain.faction.MinorFaction;
import java.text.Normalizer;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Pattern;
import java.util.stream.Stream;

/**
 * Finds the thing of today that an old link or an old address means. A key can also be written as it stands in an address, with small
 * letters and hyphens.
 *
 * @param pages      everything that has a page of its own today, by its key
 * @param successors what stands today for a key that has none: the first level of a District, the quest that the old site showed in its place,
 *                   the technology that has the name now
 * @param names      what a player can meet or get, and the higher levels of Districts, by name as it stands in an address
 */
public record OldThings(Map<String, Ref> pages, Map<String, Ref> successors, Map<String, List<Ref>> names, OldFactions factions) {
    /** The old site had keys of its own for some kinds. Both as they stand in an address. */
    private record Changed(String old, String today) {}

    private static final List<Changed> CHANGED_KEYS = List.of(
            new Changed("actiontype(.+)", "armyactiontype$1"),
            new Changed("counciloreffect-(.+)", "counciloreffectdefinition-$1"),
            new Changed("partnereffect-(.+)", "effect-$1"),
            new Changed("victorycondition-.+-([a-z]+)-\\d+", "endgameconditiontype$1"),
            new Changed("victorypath-(.+)", "endgamevictorypath$1"));

    private static final Pattern MARK_OR_APOSTROPHE = Pattern.compile("\\p{M}|['’]");
    private static final Pattern NO_LETTER_OR_DIGIT = Pattern.compile("[^a-z0-9]+");
    private static final Pattern HYPHEN_AT_AN_END = Pattern.compile("^-|-$");

    public static OldThings of(GameData game) {
        Map<String, Ref> pages = new HashMap<>();
        Map<String, Ref> successors = new HashMap<>();
        game.things().byKey().forEach((key, thing) -> thing.levelOf()
                .ifPresentOrElse(first -> successors.put(inAddress(key), first), () -> pages.put(inAddress(key), thing.ref())));

        OldBuildings buildings = OldBuildings.of(game);
        buildings.old().keySet().forEach(key -> buildings.find(key).ifPresent(today -> successors.put(inAddress(key), today)));
        OldQuests quests = OldQuests.of(game.quests().quests());
        quests.partners().keySet().forEach(key -> quests.find(key).ifPresent(today -> successors.put(inAddress(key), today)));
        OldTechnologies technologies = OldTechnologies.of(game);
        OldTechnologies.namesOfDroppedKeys().keySet().forEach(key -> technologies.find(firstWord(key), key)
                .ifPresent(today -> successors.put(inAddress(key), today.ref())));

        Stream<Ref> factions = Stream.concat(game.majorFactions().stream().map(MajorFaction::ref), game.minorFactions().stream().map(MinorFaction::ref));
        return new OldThings(Map.copyOf(pages), Map.copyOf(successors), names(game, buildings), new OldFactions(factions.toList()));
    }

    private static Map<String, List<Ref>> names(GameData game, OldBuildings buildings) {
        record Name(String name, Ref ref) {}
        Stream<Name> things = game.things().byKey().values().stream().filter(thing -> thing.listed() && thing.levelOf().isEmpty())
                .map(thing -> new Name(inAddress(thing.ref().name()), thing.ref()));
        Stream<Name> levels = buildings.old().values().stream().filter(building -> buildings.pages().containsKey(building.firstLevel()))
                .map(building -> new Name(inAddress(building.name()), buildings.pages().get(building.firstLevel())));
        return Stream.concat(things, levels).distinct().collect(groupingBy(Name::name, mapping(Name::ref, toList())));
    }

    /** In the key of a technology for one faction this is the faction. */
    private static String firstWord(String key) {
        return key.substring(0, key.indexOf('_'));
    }

    /** A name or a key as it stands in an address: {@code matriarchs-eye} for Matriarch's Eye. */
    public static String inAddress(String words) {
        String letters = MARK_OR_APOSTROPHE.matcher(Normalizer.normalize(words, Normalizer.Form.NFKD)).replaceAll("").toLowerCase(Locale.ROOT);
        return HYPHEN_AT_AN_END.matcher(NO_LETTER_OR_DIGIT.matcher(letters).replaceAll("-")).replaceAll("");
    }

    /** @return itself, or what took its place. Empty when nothing did */
    public Optional<Ref> find(String key) {
        return Optional.ofNullable(successors.get(inAddress(key))).or(() -> itself(key));
    }

    /** A faction also by the words that old links have for it. */
    public Optional<Ref> faction(String word) {
        return factions.find(word);
    }

    /** Only the thing that has this key today, or had it on the old site. */
    public Optional<Ref> itself(String key) {
        String asked = inAddress(key);
        return Optional.ofNullable(pages.get(asked)).or(() -> CHANGED_KEYS.stream().filter(changed -> asked.matches(changed.old()))
                .findFirst().map(changed -> pages.get(asked.replaceFirst(changed.old(), changed.today()))));
    }

    /**
     * For a key that nothing has any more.
     *
     * @param name as it stands in an address
     * @return the only one of these kinds with this name. Of several, the one that this key was a version of, the nearest first
     */
    public Optional<Ref> named(String name, Set<Kind> kinds, String key) {
        List<Ref> namesakes = names.getOrDefault(name, List.of()).stream().filter(thing -> kinds.contains(thing.kind())).toList();
        return namesakes.size() == 1 ? Optional.of(namesakes.getFirst())
                : namesakes.stream().filter(thing -> inAddress(key).startsWith(inAddress(thing.key()) + "-"))
                        .max(Comparator.comparing(thing -> thing.key().length()));
    }
}
