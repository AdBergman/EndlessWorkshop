package ewshop.web;

import static java.util.stream.Collectors.toMap;
import static org.assertj.core.api.Assertions.assertThat;

import ewshop.application.old.OldAddress;
import ewshop.domain.GameData;
import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.gamefile.GameFile;
import ewshop.testing.AnswerFile;
import ewshop.testing.TestGameFile;
import java.io.IOException;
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
                Map.entry("districts/copper", new OldAddress("District_Copper", Optional.of("GameDust"), Optional.empty())),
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
            "Faction_Reed, /factions/Faction_Reed", "Minor_Marsh, /factions/Minor_Marsh", "Story_Reed_1, /quests/Story_Reed_1",
            "Event_Storm, /quests/events/Event_Storm", "Unit_Heron, /units?open=Unit_Heron", "District_Post, /cities?open=District_Post",
            "GameDust, /codex?view=entry&entry=GameDust", "Attack_Poke, /codex?view=entry&entry=Attack_Poke"})
    void aThingOpensOnItsPageOrInTheCodex(String key, String address) {
        assertThat(of(key)).isEqualTo(address);
    }

    @Test
    void anElderOpensWithHisFactionAsAHeroAndAsACouncilor() {
        assertThat(addresses.of(new Ref(Kind.HERO, "Elder_Marsh", "Mother Midge"))).isEqualTo("/factions/Minor_Marsh#gets");
        assertThat(of("Notable_Elder_Marsh")).isEqualTo("/factions/Minor_Marsh#gets");
    }

    @ParameterizedTest
    @CsvSource({
            "units/beacon, Unit_Beacon", "districts/tall-lamp-post, District_Post", "districts/copper, GameDust",
            "units/another-name/unit-heron, Unit_Heron", "units/beacon/unit-heron, Unit_Heron", "units/beacon/unit-of-old, Unit_Beacon"})
    void anOldAddressLeadsToItsThingByTheListOrByTheKeyAtItsEnd(String address, String key) {
        assertThat(addresses.thingAt(address)).map(Ref::key).contains(key);
    }

    @ParameterizedTest
    @ValueSource(strings = {"units/ghost", "units/heron", "units/heron/unit-of-old", "units/beacon/more/of-it", "units", ""})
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
