package ewshop.seo;

import static java.util.stream.Collectors.toMap;
import static org.assertj.core.api.Assertions.assertThat;

import ewshop.application.old.OldAddress;
import ewshop.domain.GameData;
import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.domain.Thing;
import ewshop.gamefile.GameFile;
import ewshop.testing.AnswerFile;
import ewshop.testing.TestGameFile;
import java.io.IOException;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import tools.jackson.databind.json.JsonMapper;

class AddressesTest {
    private final GameData game = GameFile.read(TestGameFile.create());
    private final Addresses addresses = new Addresses(game, oldAddresses());

    /** Of the invented game, for the real list has only keys of the real one. */
    static Map<String, OldAddress> oldAddresses() {
        return Map.ofEntries(
                old("units/beacon", "Unit_Beacon"), old("bonuses/dazzled/status-dazzled-2", "Status_Dazzled_2"), old("units/ghost", "Unit_Ghost"),
                old("traits/evensong", "Trait_Choir_2"), old("abilities/wit-of-old", "UnitAbility_Hero_IntellectTrad"),
                old("districts/tall-lamp-post", "District_Post_2"), old("districts/attic", "District_Tier2_HeroDen"),
                old("actions/mukag-light01", "ActionTypeMukagLight01"),
                old("factions/reed-folk", "Faction_Reed"), old("minorfactions/marsh-choir", "Minor_Marsh"), old("quests/lights-out", "Story_Reed_1"),
                old("councilors/mother-midge", "Notable_Elder_Marsh"), old("heroes/old-wickman", "Hero_Nobody"));
    }

    private static Map.Entry<String, OldAddress> old(String address, String key) {
        return Map.entry(address, new OldAddress(key));
    }

    private String of(String key) {
        return addresses.of(game.things().find(key).orElseThrow().ref());
    }

    @ParameterizedTest
    @CsvSource({
            "Unit_Beacon,                     /encyclopedia/units/beacon",
            "Status_Dazzled_2,                /encyclopedia/bonuses/dazzled/status-dazzled-2",
            "Trait_Choir_2,                   /encyclopedia/traits/evensong",
            "UnitAbility_Hero_IntellectTrad,  /encyclopedia/abilities/wit-of-old"})
    void aThingKeepsItsOldAddressAlsoWhenItHasAnotherNameToday(String key, String address) {
        assertThat(of(key)).isEqualTo(address);
    }

    /** The game has dropped the key that the old address stood for. */
    @Test
    void aThingWithoutAnOldAddressTakesThatOfTheOneWhosePlaceAndNameItHas() {
        assertThat(of("District_HeroDen")).isEqualTo("/encyclopedia/districts/attic");
    }

    @ParameterizedTest
    @CsvSource({
            "Unit_Heron,    /encyclopedia/units/heron/unit-heron",
            "Trait_Choir_1, /encyclopedia/traits/evensong/trait-choir-1",
            "GameDust,      /encyclopedia/words/copper/gamedust",
            "Skill_Swing,   /heroes?open=Skill_Swing", "Tree_Net,      /heroes?open=Tree_Net",
            "Attack_Poke,   /codex?view=entry&entry=Attack_Poke",
            "District_Post, /encyclopedia/districts/lamp-post/district-post"})
    void everyOtherThingHasItsKeyInItsAddressOrStandsOnTheSite(String key, String address) {
        assertThat(of(key)).isEqualTo(address);
    }

    @ParameterizedTest
    @CsvSource({
            "Faction_Reed, /factions/Faction_Reed", "Minor_Marsh, /factions/Minor_Marsh", "Story_Reed_1, /quests/Story_Reed_1",
            "Event_Storm, /quests/events/Event_Storm", "District_Post_4, /encyclopedia/districts/lamp-post/district-post",
            "Notable_Elder_Marsh, /encyclopedia/councilors/mother-midge"})
    void whatHasAPageOnTheSiteStandsThereAndALevelAtItsDistrict(String key, String address) {
        assertThat(of(key)).isEqualTo(address);
    }

    @Test
    void anElderStandsWithHisFactionAsAHero() {
        var elder = new Ref(Kind.HERO, "Elder_Marsh", "Mother Midge");

        assertThat(addresses.of(elder)).isEqualTo("/factions/Minor_Marsh#gets");
    }

    @Test
    void noTwoThingsHaveTheSameAddressAndEachLeadsBackToItsThing() {
        assertThat(game.things().byKey().values()).filteredOn(thing -> thing.levelOf().isEmpty()).extracting(Thing::ref)
                .allSatisfy(thing -> assertThat(standingAt(addresses.of(thing))).isIn(Optional.of(thing), Optional.empty()))
                .extracting(addresses::of).doesNotHaveDuplicates();
    }

    /** @return empty for an address of the site itself */
    private Optional<Ref> standingAt(String address) {
        return Optional.of(address).filter(inside -> inside.startsWith("/encyclopedia/"))
                .map(inside -> addresses.thingAt(inside.substring("/encyclopedia/".length())).orElseThrow());
    }

    @ParameterizedTest
    @CsvSource({
            "units/beacon, Unit_Beacon", "districts/tall-lamp-post, District_Post", "districts/attic, District_HeroDen",
            "units/another-name/unit-heron, Unit_Heron", "units/heron, Unit_Heron", "bonuses/dazzled, Status_Dazzled",
            "districts/lamp-post-to-the-moon, District_Post", "units/heron/unit-heron-of-old, Unit_Heron",
            "heroes/old-wickman/hero-nobody-else, Hero_Nobody"})
    void anAddressLeadsToItsThingByTheListThenByTheKeyThenByTheName(String address, String key) {
        assertThat(addresses.thingAt(address)).map(Ref::key).contains(key);
    }

    /** The word has another address of its own, though the old one has the same name. */
    @Test
    void anOldAddressCanStandForSomethingThatOnlyAHandCouldFind() {
        var old = new HashMap<>(oldAddresses());
        old.put("districts/copper", new OldAddress("District_Copper", Optional.of("GameDust"), Optional.empty()));
        var addresses = new Addresses(game, old);

        assertThat(addresses.thingAt("districts/copper")).map(addresses::of).contains("/encyclopedia/words/copper/gamedust");
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "units/ghost", "units/nobody", "units/evensong", "traits/embers/more/of-it", "improvements/soup-kitchen", "units", "words/dazzled"})
    void nothingStandsAtAnyOtherAddress(String address) {
        assertThat(addresses.thingAt(address)).isEmpty();
    }

    /** The frontend has the same table. Its test fails when the two are not the same. */
    @Test
    void theFrontendOpensEveryKindAtTheSamePlace() throws IOException {
        var openings = Stream.of(Kind.values()).map(kind -> new Ref(kind, "Odd Key & 1/" + kind, "Any Name")).map(thing -> {
            var opening = new LinkedHashMap<String, Object>();
            opening.put("thing", Stream.of(Map.entry("kind", thing.kind().toString()), Map.entry("key", thing.key()), Map.entry("name", thing.name()))
                    .collect(toMap(Map.Entry::getKey, Map.Entry::getValue, (first, _) -> first, LinkedHashMap::new)));
            opening.put("address", addresses.onTheSite(thing).orElse(null));
            return opening;
        }).toList();

        AnswerFile.isUpToDate("addresses", "Openings", JsonMapper.shared().writeValueAsString(openings));
    }
}
