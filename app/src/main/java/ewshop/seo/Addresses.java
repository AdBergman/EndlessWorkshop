package ewshop.seo;

import static java.util.Comparator.naturalOrder;

import ewshop.application.old.OldAddress;
import ewshop.application.old.OldThings;
import ewshop.domain.GameData;
import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.domain.faction.MinorFaction;
import java.util.EnumSet;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Pattern;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import org.springframework.web.util.UriComponentsBuilder;

/** Where every thing of the game stands, on the site and for search engines, and what stands at an address of the encyclopedia. */
@Component
class Addresses {
    static final String ENCYCLOPEDIA = "/encyclopedia";

    /** The old site had a District once for each faction that builds it. */
    private static final Pattern FACTION_OF_A_DISTRICT = Pattern.compile("^[A-Za-z]+_(?=District_)");

    private static final String WHAT_A_FACTION_GIVES = "/factions/{key}#gets";

    private final OldThings things;
    private final Map<String, OldAddress> old;
    private final Map<String, String> addressesOfOldKeys = new HashMap<>();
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
        game.minorFactions().forEach(faction -> addItsElder(faction, game.oldHeroes()));

        List<String> addresses = old.keySet().stream().sorted(naturalOrder()).toList();
        addresses.forEach(address -> addressesOfOldKeys.putIfAbsent(old.get(address).key(), address));
        addresses.forEach(address -> things.itself(old.get(address).key()).ifPresent(thing -> kept.putIfAbsent(thing.key(), address)));
        // What has the name and no old address of its own needs no new one either.
        addresses.forEach(address -> thingAt(address).filter(thing -> Listing.of(thing.kind()).equals(Listing.of(listIn(address))))
                .filter(thing -> nameIn(address).equals(OldThings.inAddress(thing.name()))).ifPresent(thing -> kept.putIfAbsent(thing.key(), address)));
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

    /** Where the old encyclopedia had a key: what stands behind {@code /encyclopedia/}. */
    Optional<String> ofOldKey(String key) {
        return Optional.ofNullable(addressesOfOldKeys.get(key));
    }

    /**
     * The only thing of today with this name, of whatever kind. A District of one faction can be one of the common ones today.
     *
     * @param name   as the old site had it
     * @param oldKey that nothing has any more
     */
    Optional<Ref> named(String name, String oldKey) {
        return things.named(OldThings.inAddress(name), EnumSet.allOf(Kind.class), oldKey)
                .or(() -> things.find(FACTION_OF_A_DISTRICT.matcher(oldKey).replaceFirst("")));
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

    /** What the site shows of any thing. The Codex has an entry for whatever stands nowhere else. */
    String onTheSiteOrInTheCodex(Ref thing) {
        return onTheSite(thing).orElseGet(() -> address("/codex?view=entry&entry={key}", thing.key()));
    }

    /**
     * The one address that a search engine knows it by, for good. The key in it decides and the name is decoration, so another name or a
     * namesake in the next version of the game breaks nothing. What has no page in the encyclopedia stands on the site.
     */
    String of(Ref thing) {
        Ref today = things.find(thing.key()).orElse(thing);
        boolean isAnElder = today.kind() == Kind.HERO && factionsOfElders.containsKey(today.key());
        return Listing.of(today.kind()).filter(listing -> listing.isHere() && !isAnElder)
                .map(listing -> ENCYCLOPEDIA + "/" + kept.getOrDefault(today.key(), madeFor(today, listing)))
                .orElseGet(() -> onTheSiteOrInTheCodex(today));
    }

    /** "/encyclopedia/abilities/swarm". The others of the name have their key behind it. */
    boolean isWithoutAKey(Ref thing) {
        return of(thing).startsWith(ENCYCLOPEDIA + "/") && of(thing).split("/").length == 4;
    }

    private static String madeFor(Ref thing, Listing listing) {
        return String.join("/", listing.word, OldThings.inAddress(thing.name()), OldThings.inAddress(thing.key()));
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
        return things.find(key).or(() -> Optional.ofNullable(old.get(address)).flatMap(this::standsFor))
                .or(() -> things.named(parts[1], Listing.of(parts[0]).map(list -> list.kinds).orElse(Set.of()), key))
                .or(() -> whatItMeant(address).flatMap(this::standsFor));
    }

    private Optional<Ref> standsFor(OldAddress address) {
        return things.find(address.key()).or(() -> address.today().flatMap(things::find));
    }

    /**
     * Empty when the old encyclopedia had no such address. For the second thing with a name it put the key behind the name, and not all of
     * these are in the list: then it is what the first one was.
     */
    Optional<OldAddress> whatItMeant(String address) {
        return Optional.ofNullable(old.get(address)).or(() -> Optional.ofNullable(old.get(address.replaceFirst("/[^/]*$", ""))));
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
