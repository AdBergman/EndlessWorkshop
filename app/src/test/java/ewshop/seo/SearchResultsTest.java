package ewshop.seo;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.application.codex.Codex;
import ewshop.application.codex.Entry;
import ewshop.domain.Active;
import ewshop.domain.EffectLine;
import ewshop.domain.GameData;
import ewshop.domain.Kind;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import ewshop.gamefile.GameFile;
import ewshop.testing.TestGameFile;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;

/** Things that do the same must not look the same in a search. */
class SearchResultsTest {
    private static final EffectLine WHEN = line("When pulling:", false);
    private static final EffectLine HOLDS = line("Holds 5 more Moths per Knot", true);

    private final GameData game = GameFile.read(TestGameFile.create());
    private final Codex codex = Codex.of(game);
    private final Addresses addresses = new Addresses(game, AddressesTest.oldAddresses());
    private final AllFacts facts = new AllFacts(game, addresses);

    private static EffectLine line(String words, boolean under) {
        return new EffectLine(List.of(new Piece(Optional.of(words), Optional.empty(), Optional.empty(), false, false)), under, Optional.empty());
    }

    private Entry entry(String name, EffectLine... lines) {
        return codex.find("Ability_Flash").orElseThrow().toBuilder().ref(new Ref(Kind.ABILITY, "Ability_" + name, name)).active(Optional.empty())
                .effects(Optional.of(List.of(lines))).whoHas(Optional.empty()).brings(Optional.empty()).sameName(Optional.empty()).build();
    }

    private List<String> descriptions(Entry... entries) {
        var results = new SearchResults(facts, new Namesakes(codex::find, addresses, facts), () -> Stream.of(entries));
        return Stream.of(entries).map(results::of).map(SearchResult::description).toList();
    }

    @Test
    void whatNothingElseDoesStaysAsItIs() {
        assertThat(descriptions(entry("Pull", line("+1 Hold", false)), entry("Push", line("+2 Hold", false)))).containsExactly("+1 Hold.", "+2 Hold.");
    }

    @Test
    void eachBeginsWithTheLineThatTheOthersDoNotHave() {
        String[] same = {"Holds ".repeat(10), "Pulls ".repeat(10), "Shakes ".repeat(10)};
        EffectLine[] long1 = Stream.concat(Stream.concat(Stream.of(WHEN), Stream.of(same).map(words -> line(words.strip(), true))),
                Stream.of(line("Wakes the Owls", true))).toArray(EffectLine[]::new);
        EffectLine[] long2 = Stream.concat(Stream.concat(Stream.of(WHEN), Stream.of(same).map(words -> line(words.strip(), true))),
                Stream.of(line("Wakes nobody", true))).toArray(EffectLine[]::new);

        assertThat(descriptions(entry("Pull", long1), entry("Push", long2))).satisfiesExactly(
                first -> assertThat(first).startsWith("When pulling: Wakes the Owls. Holds Holds").hasSizeLessThanOrEqualTo(155),
                second -> assertThat(second).startsWith("When pulling: Wakes nobody. Holds Holds"));
    }

    @Test
    void howItIsUsedTellsTwoLevelsApart() {
        Active active = codex.find("Ability_Swing").flatMap(Entry::active).orElseThrow();
        Entry first = entry("Pull I", WHEN, HOLDS).toBuilder().active(Optional.of(active)).build();
        Entry second = entry("Pull II", WHEN, HOLDS);

        assertThat(descriptions(first, second)).satisfiesExactly(
                used -> assertThat(used).matches("[^·]+\\. When pulling: Holds 5 more Moths per Knot\\."),
                named -> assertThat(named).isEqualTo("Pull II. When pulling: Holds 5 more Moths per Knot."));
    }

    @Test
    void whoseItIsTellsThemApartAndWhereTheGameHasNothingTheirNameDoes() {
        Entry reed = entry("Pull", HOLDS.notUnder()).toBuilder().faction(Optional.of(new Ref(Kind.MAJOR_FACTION, "Faction_Reed", "Reed Folk"))).build();

        assertThat(descriptions(reed, entry("Pull Again", HOLDS.notUnder()), entry("Push", HOLDS.notUnder()))).containsExactly(
                "Reed Folk. Holds 5 more Moths per Knot.", "Pull Again: Holds 5 more Moths per Knot.", "Push: Holds 5 more Moths per Knot.");
    }
}
