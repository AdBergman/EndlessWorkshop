package ewshop.encyclopedia;

import static java.util.Comparator.naturalOrder;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.toSet;

import ewshop.core.GameData;
import ewshop.core.Kind;
import ewshop.core.OldAddress;
import ewshop.core.OldThings;
import ewshop.core.Ref;
import ewshop.core.faction.MinorFaction;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Stream;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import org.springframework.web.util.UriComponentsBuilder;

/** Where every thing of the game stands, on the site and for search engines, and what stands at an address of the encyclopedia. */
@Component
class Addresses {
    static final String ENCYCLOPEDIA = "/encyclopedia";

    /** These have a whole page on the site, and none in the encyclopedia. The others are a row in a list there. */
    private static final Set<Kind> WITH_A_PAGE_ON_THE_SITE = Set.of(Kind.MAJOR_FACTION, Kind.MINOR_FACTION, Kind.NARRATIVE_EVENT, Kind.QUEST);

    private static final String WHAT_A_FACTION_GIVES = "/factions/{key}#gets";
    private static final Map<String, Set<Kind>> KINDS_IN_A_LIST = Stream.of(Kind.values()).collect(groupingBy(Addresses::listOf, toSet()));

    private final OldThings things;
    private final Map<String, OldAddress> old;
    /** The kinds of the old encyclopedia, as they stand in an address. Each has a page with its list. */
    private final Set<String> oldLists;
    /** What stands behind {@code /encyclopedia/}, by the key of the thing. */
    private final Map<String, String> kept = new HashMap<>();
    /** The key of his minor faction, by the two that an Elder has: one as a councilor and one as a hero. */
    private final Map<String, String> factionsOfElders = new HashMap<>();

    @Autowired
    Addresses(GameData game) {
        this(game, OldAddress.all());
    }

    Addresses(GameData game, Map<String, OldAddress> old) {
        this.things = OldThings.of(game);
        this.old = old;
        oldLists = old.keySet().stream().map(Addresses::listIn).collect(toSet());
        game.minorFactions().forEach(faction -> addItsElder(faction, game.oldHeroes()));

        List<String> addresses = old.keySet().stream().sorted(naturalOrder()).toList();
        addresses.forEach(address -> things.itself(old.get(address).key()).ifPresent(thing -> kept.putIfAbsent(thing.key(), address)));
        // What has the name and no old address of its own needs no new one either.
        addresses.forEach(address -> thingAt(address).filter(thing -> nameIn(address).equals(OldThings.inAddress(thing.name())))
                .ifPresent(thing -> kept.putIfAbsent(thing.key(), address)));
    }

    /** The key of the hero is the end of the key of the councilor. */
    private void addItsElder(MinorFaction faction, List<String> heroes) {
        String councilor = faction.elder().ref().key();
        factionsOfElders.put(councilor, faction.ref().key());
        heroes.stream().filter(hero -> councilor.endsWith("_" + hero)).forEach(hero -> factionsOfElders.put(hero, faction.ref().key()));
    }

    /** The thing of today for what an old link has: its key, or for a faction also a name. */
    Optional<Ref> find(String keyOrFaction) {
        return things.find(keyOrFaction).or(() -> things.faction(keyOrFaction));
    }

    /** Where it opens on the site itself. Empty when that is the Codex. */
    Optional<String> onTheSite(Ref thing) {
        return ofElder(thing.key()).or(() -> pageOf(thing.kind()).map(page -> address(page, thing.key())));
    }

    /** An Elder has no page of his own: he comes with his minor faction. */
    Optional<String> ofElder(String key) {
        return Optional.ofNullable(factionsOfElders.get(key)).map(faction -> address(WHAT_A_FACTION_GIVES, faction));
    }

    /** The same as in {@code frontend/src/app/addresses.ts}. */
    private static Optional<String> pageOf(Kind kind) {
        return Optional.ofNullable(switch (kind) {
            case DISTRICT, EXTRACTOR, IMPROVEMENT, RESOURCE -> "/cities?open={key}";
            case EQUIPMENT -> "/heroes?view=equipment&open={key}";
            case HERO, HERO_SKILL, HERO_SKILL_TREE -> "/heroes?open={key}";
            case MAJOR_FACTION, MINOR_FACTION -> "/factions/{key}";
            case NARRATIVE_EVENT -> "/quests/events/{key}";
            case QUEST -> "/quests/{key}";
            case TECHNOLOGY -> "/tech?open={key}";
            case TREATY -> "/factions?view=treaties&open={key}";
            case UNIT -> "/units?open={key}";
            default -> null;
        });
    }

    /**
     * The one address that a search engine knows it by, for good. The key in it decides and the name is decoration, so another name or a
     * namesake in the next version of the game breaks nothing.
     */
    String of(Ref thing) {
        Ref today = things.find(thing.key()).orElse(thing);
        boolean standsOnTheSite = WITH_A_PAGE_ON_THE_SITE.contains(today.kind())
                || today.kind() == Kind.HERO && factionsOfElders.containsKey(today.key());
        return standsOnTheSite ? onTheSite(today).orElseThrow() : ENCYCLOPEDIA + "/" + kept.getOrDefault(today.key(), madeFor(today));
    }

    private static String madeFor(Ref thing) {
        return String.join("/", listOf(thing.kind()), OldThings.inAddress(thing.name()), OldThings.inAddress(thing.key()));
    }

    /**
     * What stands at an address of the encyclopedia today: by the list of the old ones, then by the key at its end, then by the name in it.
     *
     * @param address what stands behind {@code /encyclopedia/}
     */
    Optional<Ref> thingAt(String address) {
        String[] parts = address.split("/");
        if (parts.length < 2 || parts.length > 3) {
            return Optional.empty();
        }
        String atItsEnd = parts.length == 3 ? parts[2] : "";
        String key = old.containsKey(address) ? old.get(address).key() : atItsEnd;
        return things.find(key).or(() -> things.named(parts[1], KINDS_IN_A_LIST.getOrDefault(parts[0], Set.of()), key))
                .or(() -> whatItMeant(address).flatMap(meant -> things.find(meant.key())));
    }

    /**
     * Empty when the old encyclopedia had no such address. For the second thing with a name it put the key behind the name, and not all of
     * these are in the list: then it is what the first one was.
     */
    Optional<OldAddress> whatItMeant(String address) {
        return Optional.ofNullable(old.get(address)).or(() -> Optional.ofNullable(old.get(address.replaceFirst("/[^/]*$", ""))));
    }

    boolean isAList(String list) {
        return oldLists.contains(list);
    }

    /** The word for a kind in an address. The old encyclopedia had two or three kinds in one list sometimes. */
    private static String listOf(Kind kind) {
        return switch (kind) {
            case ABILITY -> "abilities";
            case ACTION, CONSTRUCTION_ACTION, FACTION_ACTION -> "actions";
            case BATTLE_SKILL -> "battleskills";
            case COST_MODIFIER, STATUS -> "bonuses";
            case COUNCILOR_EFFECT -> "counciloreffects";
            case DEED -> "deeds";
            case DISTRICT -> "districts";
            case EQUIPMENT -> "equipment";
            case ERA_EFFECT -> "eraeffects";
            case EXTRACTOR -> "extractors";
            case HERO -> "heroes";
            case HERO_SKILL -> "heroskills";
            case HERO_SKILL_TREE -> "heroskilltrees";
            case IMPROVEMENT -> "improvements";
            case MAJOR_FACTION -> "factions";
            case MINOR_FACTION -> "minorfactions";
            case NARRATIVE_EVENT -> "events";
            case NATURAL_WONDER -> "naturalwonders";
            case NOTABLE -> "councilors";
            case PARTNER_EFFECT -> "partnereffects";
            case POINT_OF_INTEREST -> "pointsofinterest";
            case POPULATION -> "populations";
            case QUEST -> "quests";
            case RESOURCE -> "resources";
            case RESOURCE_DEPOSIT -> "resourcedeposits";
            case TECHNOLOGY -> "tech";
            case TERM -> "words";
            case TERRAIN -> "terrains";
            case TRAIT -> "traits";
            case TREATY -> "diplomatictreaties";
            case UNIT -> "units";
            case UNIT_CLASS -> "unitclasses";
            case VICTORY_CONDITION -> "victoryconditions";
            case VICTORY_PATH -> "victorypaths";
        };
    }

    static String listIn(String address) {
        return address.split("/")[0];
    }

    static String nameIn(String address) {
        return address.split("/")[1];
    }

    static String address(String page, String key) {
        return UriComponentsBuilder.fromUriString(page).encode().buildAndExpand(key).toUriString();
    }
}
