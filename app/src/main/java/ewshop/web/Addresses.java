package ewshop.web;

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
import java.util.regex.Pattern;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import org.springframework.web.util.UriComponentsBuilder;

/** Where every thing of the game opens on the site, and what an old link means today. */
@Component
class Addresses {
    static final String ENTRY = "/codex?view=entry&entry={key}";
    private static final String WHAT_A_FACTION_GIVES = "/factions/{key}#gets";
    /** The old site had a District once for each faction that builds it. */
    private static final Pattern FACTION_OF_A_DISTRICT = Pattern.compile("^[A-Za-z]+_(?=District_)");

    private final OldThings things;
    private final Map<String, OldAddress> old;
    private final Map<String, String> addressesOfOldKeys = new HashMap<>();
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
        old.keySet().stream().sorted(naturalOrder()).forEach(address -> addressesOfOldKeys.putIfAbsent(old.get(address).key(), address));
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

    /** What the site shows of any thing. The Codex has an entry for whatever stands nowhere else. */
    String of(Ref thing) {
        return onTheSite(thing).orElseGet(() -> address(ENTRY, thing.key()));
    }

    /** Empty when that is the Codex. */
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
            case DEED -> "/codex?view=winning#deed-{key}";
            case DISTRICT, EXTRACTOR, IMPROVEMENT, RESOURCE -> "/cities?open={key}";
            case EQUIPMENT -> "/heroes?view=equipment&open={key}";
            case HERO, HERO_SKILL, HERO_SKILL_TREE -> "/heroes?open={key}";
            case MAJOR_FACTION, MINOR_FACTION -> "/factions/{key}";
            case NARRATIVE_EVENT -> "/quests/events/{key}";
            case QUEST -> "/quests/{key}";
            case TECHNOLOGY -> "/tech?open={key}";
            case TREATY -> "/factions?view=treaties&open={key}";
            case UNIT -> "/units?open={key}";
            case VICTORY_CONDITION -> "/codex?view=winning#condition-{key}";
            case VICTORY_PATH -> "/codex?view=winning#path-{key}";
            default -> null;
        });
    }

    /**
     * What an address of the old encyclopedia means today. For the second thing with a name the old site put the key behind the name, and not all
     * of these are in the list: then the key decides, or what the first one was.
     *
     * @param address what stands behind {@code /encyclopedia/}
     */
    Optional<Ref> thingAt(String address) {
        String[] parts = address.split("/");
        if (parts.length < 2 || parts.length > 3) {
            return Optional.empty();
        }
        return inTheList(address).or(() -> parts.length == 3 ? things.find(parts[2]) : Optional.empty()).or(() -> inTheList(parts[0] + "/" + parts[1]));
    }

    private Optional<Ref> inTheList(String address) {
        return Optional.ofNullable(old.get(address)).flatMap(known -> things.find(known.key()).or(() -> known.today().flatMap(things::find)));
    }

    /** @param word such as "units" */
    boolean wasAList(String word) {
        return old.keySet().stream().anyMatch(address -> address.startsWith(word + "/"));
    }

    static String nameIn(String address) {
        return address.split("/")[1];
    }

    static String address(String page, String key) {
        return UriComponentsBuilder.fromUriString(page).encode().buildAndExpand(key).toUriString();
    }
}
