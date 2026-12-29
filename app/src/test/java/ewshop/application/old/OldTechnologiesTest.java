package ewshop.application.old;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.domain.Technology;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;

class OldTechnologiesTest {
    private final OldTechnologies technologies = new OldTechnologies(List.of(
            technology("Tech_Rope", "Rope", "Lantern", "Marsh"),
            technology("Tech_Rope_Reed", "Rope", "Reed"),
            technology("Tech_Moths", "Moths' Blessing", "Marsh"),
            technology("Tech_Markets", "Markets"),
            technology("Tech_Tide", "Tide", "Faction_Mukag"),
            technology("Tech_Tide_Kin", "Tide", "Faction_KinOfSheredyn")),
            Stream.of("Lantern", "Reed", "Marsh", "Faction_Mukag", "Faction_KinOfSheredyn", "Faction_LastLord").map(OldTechnologiesTest::faction).toList());

    @Test
    void aKeyOfTodayIsEnough() {
        assertThat(find("Lantern", "Tech_Rope_Reed")).contains("Tech_Rope_Reed");
    }

    @Test
    void aNameOfSeveralTechnologiesMeansTheOneOfTheFaction() {
        assertThat(find("Marsh", "Rope")).contains("Tech_Rope");
        assertThat(find("Reed", "Rope")).contains("Tech_Rope_Reed");
        assertThat(find("Unknown", "Rope")).isEmpty();
    }

    @Test
    void aFactionCanHaveTheWordThatTheSiteUsedBefore() {
        assertThat(find("TAHUK", "Tide")).contains("Tech_Tide");
        assertThat(find("kin", "Tide")).contains("Tech_Tide_Kin");
        assertThat(find("Faction_KinOfSheredyn", "Tide")).contains("Tech_Tide_Kin");
    }

    @Test
    void aNameOfOneTechnologyIsEnough() {
        assertThat(find("Unknown", "Moth's blessing")).contains("Tech_Moths");
    }

    @Test
    void aKeyThatTheGameHasDroppedIsFoundByItsName() {
        assertThat(find("Reed", "Necrophage_Technology_10_v2")).contains("Tech_Markets");
        assertThat(find("Reed", "Necrophage_Technology_10")).contains("Tech_Markets");
    }

    @Test
    void whatTheGameNoLongerHasIsNotFound() {
        assertThat(find("Reed", "Necrophage_Technology_09_v2")).isEmpty();
        assertThat(find("Reed", "Candle Making")).isEmpty();
    }

    private Optional<String> find(String faction, String keyOrName) {
        return technologies.find(faction, keyOrName).map(technology -> technology.ref().key());
    }

    private static Technology technology(String key, String name, String... onlyFor) {
        return Technology.builder().ref(new Ref(Kind.TECHNOLOGY, key, name))
                .onlyFor(Stream.of(onlyFor).map(OldTechnologiesTest::faction).toList()).build();
    }

    private static Ref faction(String key) {
        return new Ref(Kind.MAJOR_FACTION, key, key);
    }
}
