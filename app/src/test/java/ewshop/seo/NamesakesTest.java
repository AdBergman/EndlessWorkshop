package ewshop.seo;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.application.codex.Codex;
import ewshop.application.codex.Entry;
import ewshop.application.codex.Entry.Same;
import ewshop.application.codex.Owner;
import ewshop.domain.EffectLine;
import ewshop.domain.GameData;
import ewshop.domain.Kind;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import ewshop.domain.codex.Status;
import ewshop.domain.codex.Status.On;
import ewshop.gamefile.GameFile;
import ewshop.testing.TestGameFile;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.Test;

/** What tells two things of one name apart in a search, and which of two that say the same it should know. */
class NamesakesTest {
    private static final Ref FIRST = new Ref(Kind.ACTION, "Action_Pull", "Pull");
    private static final Ref SECOND = new Ref(Kind.ACTION, "Action_Pull_Again", "Pull");
    private static final Ref SPARK = new Ref(Kind.UNIT, "Unit_Spark", "Spark");

    private final GameData game = GameFile.read(TestGameFile.create());
    private final Addresses addresses = new Addresses(game, AddressesTest.oldAddresses());
    private final Map<String, Entry> entries = new HashMap<>();
    private final Namesakes namesakes = new Namesakes(key -> Optional.ofNullable(entries.get(key)), addresses, new AllFacts(game, addresses));

    private static List<Piece> text(String words) {
        return List.of(new Piece(Optional.of(words), Optional.empty(), Optional.empty(), false, false));
    }

    private static Same.SameBuilder seen(Ref ref) {
        return Same.builder().ref(ref).faction(Optional.empty()).on(Optional.empty()).says(Optional.empty()).saysNothingElse(true).whoHas(Optional.empty())
                .broughtBy(Optional.empty()).origin(Optional.empty());
    }

    private Entry entry(Ref ref, String words, Same other) {
        Entry entry = Codex.of(game).find("Status_Dazzled").orElseThrow().toBuilder().ref(ref).status(Optional.empty()).effects(Optional.empty())
                .never(Optional.empty()).text(Optional.of(text(words))).broughtBy(Optional.empty()).spreadBy(Optional.empty()).takenAwayBy(Optional.empty())
                .sameName(Optional.of(List.of(other))).build();
        return add(entry);
    }

    private Entry add(Entry entry) {
        entries.put(entry.ref().key(), entry);
        return entry;
    }

    @Test
    void oneOfTwoThatSayTheSameStandsForBoth() {
        Entry first = entry(FIRST, "Pull it.", seen(SECOND).build());
        Entry second = entry(SECOND, "Pull it.", seen(FIRST).build());

        assertThat(namesakes.mainOf(first)).isEqualTo(FIRST);
        assertThat(namesakes.mainOf(second)).isEqualTo(FIRST);
        assertThat(namesakes.resultOf(second)).isEqualTo(namesakes.resultOf(first));
    }

    @Test
    void theOneThatSaysMoreStandsForTheOther() {
        Entry first = entry(FIRST, "Pull it.", seen(SECOND).whoHas(Optional.of(List.of(SPARK))).build());
        Entry second = add(entry(SECOND, "Pull it.", seen(FIRST).build()).toBuilder().whoHas(Optional.of(List.of(Owner.of(SPARK, Optional.empty())))).build());

        assertThat(namesakes.mainOf(first)).isEqualTo(SECOND);
        assertThat(namesakes.mainOf(second)).isEqualTo(SECOND);
    }

    /** Its address has no key in it: that is the one that people find today. */
    @Test
    void theOneWithTheAddressOfTodayStandsForItselfAlthoughAnotherSaysMore() {
        Ref today = new Ref(Kind.TRAIT, "Trait_Choir_2", "Evensong");
        Ref other = new Ref(Kind.TRAIT, "Trait_Choir_1", "Evensong");
        Entry first = entry(today, "Sing.", seen(other).whoHas(Optional.of(List.of(SPARK))).build());
        Entry second = add(entry(other, "Sing.", seen(today).build()).toBuilder().whoHas(Optional.of(List.of(Owner.of(SPARK, Optional.empty())))).build());

        assertThat(namesakes.mainOf(first)).isEqualTo(today);
        assertThat(namesakes.mainOf(second)).isEqualTo(other);
    }

    @Test
    void whatIsDifferentBehindTheCutStandsFirst() {
        String start = "Pull the rope that hangs beside the door of the lamplighter and wait until somebody wakes up, comes down the long stairs "
                + "with a candle in the hand and opens. ";
        var more = List.of(new EffectLine(text(start + "Pull twice at night."), false, Optional.empty()));
        Entry first = entry(FIRST, start, seen(SECOND).says(Optional.of(more)).saysNothingElse(false).build());
        Entry second = entry(SECOND, start + "Pull twice at night.", seen(FIRST).says(Optional.of(List.of(
                new EffectLine(text(start), false, Optional.empty())))).saysNothingElse(false).build());

        assertThat(namesakes.mainOf(second)).isEqualTo(SECOND);
        assertThat(namesakes.resultOf(second).description()).startsWith("Pull twice at night. Pull the rope that hangs").endsWith("…");
        assertThat(namesakes.resultOf(first).description()).startsWith("Pull the rope that hangs");
    }

    @Test
    void twoStatusesOnSomethingElseAreNotTheSame() {
        Ref night = new Ref(Kind.STATUS, "Status_Night", "Tired");
        Ref day = new Ref(Kind.STATUS, "Status_Day", "Tired");
        Entry onAUnit = add(entry(night, "Yawns.", seen(day).on(Optional.of(On.ARMY)).build()).toBuilder().status(Optional.of(status(On.UNIT, true))).build());
        add(entry(day, "Yawns.", seen(night).on(Optional.of(On.UNIT)).inBattle(true).build()).toBuilder().status(Optional.of(status(On.ARMY, false))).build());

        assertThat(namesakes.mainOf(onAUnit)).isEqualTo(night);
        assertThat(namesakes.resultOf(onAUnit).description()).isEqualTo("Status on a Unit, in battle. Negative Status: Yawns.");
    }

    private static Status status(On on, boolean inBattle) {
        return new Status(on, inBattle, false, Optional.empty(), false, Optional.empty(), false, false, Optional.empty(), Optional.empty());
    }
}
