package ewshop.encyclopedia;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.atelier.GameFile;
import ewshop.core.GameData;
import ewshop.core.Kind;
import ewshop.core.Ref;
import ewshop.core.codex.Codex;
import ewshop.core.codex.Entry;
import ewshop.testing.TestGameFile;
import java.nio.file.Path;
import java.util.List;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

/** What the records say about a thing beside its entry in the Codex: its numbers, its parts and what a search shows. */
class FactsTest {
    private static final Pattern TAGS = Pattern.compile("<[^>]*>");
    private static final Ref REED = faction("Reed Folk");
    private static final Ref OWLS = faction("Owl Court");
    private static final Ref GUILD = faction("Lantern Guild");

    private final Path file = TestGameFile.create();
    private final GameData game = GameFile.read(file);
    private final Codex codex = Codex.of(game);
    private final Addresses addresses = new Addresses(game, AddressesTest.oldAddresses());
    private final AllFacts facts = new AllFacts(game, addresses);
    private final EntryPage pages = new EntryPage(addresses, facts, game.codex().statuses(),
            new GameWords(addresses, game.codex().drafts()), 321);

    private static Ref faction(String name) {
        return new Ref(Kind.MAJOR_FACTION, "Faction_" + name, name);
    }

    private Entry entry(String key) {
        return codex.find(key).orElseThrow();
    }

    private String page(String key) {
        return pages.of(entry(key)).code();
    }

    /** Without its tags. */
    private String words(String key) {
        return TAGS.matcher(page(key)).replaceAll(" ").replaceAll("\\s+", " ").replace("&#39;", "'").strip();
    }

    @Test
    void aUnitHasItsValuesInBoxesAndNotAsBonuses() {
        assertThat(page("Unit_Beacon")).contains("<div class=\"says\"><dl class=\"numbers\"><div><dt>Health</dt><dd>62</dd></div>"
                + "<div><dt>Damage</dt><dd>11–14</dd></div><div><dt>Defense</dt><dd>7</dd></div><div><dt>Critical</dt><dd>None</dd></div>"
                + "<div><dt>Range</dt><dd>6</dd></div><div><dt>Movement</dt><dd>2</dd></div>"
                + "<div><dt>Vision Range</dt><dd>4</dd></div><div><dt>Upkeep</dt><dd>Not known</dd></div>"
                + "<div><dt>Era</dt><dd>2</dd></div><div><dt>Class</dt><dd>Torchbearer</dd></div>"
                + "<div><dt>To evolve</dt><dd>350 Copper · 5 Lamp Oil</dd></div></dl></div>");
        assertThat(words("Unit_Spark")).contains("Critical 15%", "Upkeep 1 Dust Era From the start", "To recruit from 100 Labour");
        assertThat(words("Unit_Drifter")).contains("Era No fixed Era");
    }

    @Test
    void aUnitSaysWhatItEvolvesFromAndIntoWhatItCanDoAndHowToGetIt() {
        assertThat(words("Unit_Beacon")).containsSubsequence("Open in Units", "Evolution Evolves from Spark Evolves into Lighthouse",
                "Abilities Glow Comes with its class When it burns: Adds 3 Flames", "How to get it Technology Ground Lens (Era 2)", "Costs more copper");
        assertThat(page("Unit_Beacon")).contains("<a href=\"/encyclopedia/units/lighthouse/unit-lighthouse\">Lighthouse</a>");
        // What every one of its class has comes after what is its own. The game says nothing about some.
        assertThat(words("Unit_Spark")).contains("Abilities 3 Kindle +1 Range on everybody Sudden Flash The game says nothing about it. Glow Comes with its class");
        assertThat(words("Unit_Drifter")).contains("Trait the game has no name for it", "Afraid of the Dark (only for the Reed Folk, not in every version of it)");
    }

    @Test
    void whatNobodyKnowsAboutAUnitIsSaid() {
        assertThat(words("Unit_Lighthouse")).contains("Range 6 Vision Range 4 Upkeep 9 Dust", "Health, Damage, Defense, Critical and Movement: Not known.")
                .doesNotContain("Health 0");
    }

    @Test
    void aHeroHasItsNumbersWithGearAndWhatItDoesInTheCouncil() {
        assertThat(words("Hero_Ember")).containsSubsequence("Health 120 Damage 12–18 Defense 10 Critical 5% Range 3 Movement 3 Strength 6 Patience 5 Wit 3 Warmth 2",
                "Class Lamplighter At level 1, wearing Silver Snuffer .", "In the Council Oil for All Keeper of the Oil +5 Warm Nights", "Traits 2 Drowsy +1 Warmth",
                "Abilities 2 Blinding Glare Once in a battle · up to 2 tiles away", "Glow Comes with its class",
                "Starting army First Lights (only for the Lantern Guild)", "Hero Draft for the Lantern Guild, and where their Population lives");
        assertThat(words("Hero_Pike")).contains("At level 1, wearing nothing.").doesNotContain("Hero Draft", "Traits");
    }

    @Test
    void aSkillSaysWhereAHeroLearnsItAndWhoCan() {
        assertThat(words("Ability_Wide_Swing")).contains("Active Skill Wide Swing Open in Heroes", "Hero Skill, level 4 of the Tree of Nets. Twice in a battle",
                "Which Heroes can learn it 2 Ember and Old Pike").doesNotContain("Who has it");
        assertThat(words("Ability_Swing")).contains("Hero Skill, from the start in the Tree of Lanterns and the Tree of Nets.");
        assertThat(words("Ability_Glow")).doesNotContain("Hero Skill");
    }

    @Test
    void equipmentSaysWhatItAddsWhereItCanBeFoundAndItsTaleLast() {
        assertThat(words("Equipment_Snuffer")).containsSubsequence("Defense +10 Strength +2 Type One-handed weapon Rarity Uncommon For Lamplighters only Sells for 50 Dust",
                "What it does Blinding Glare Once in a battle", "Where it can come from Curiosity Crate Fortress Old Cellar, danger level 2",
                "After a battle with Lantern Guild and Marsh Choir ; Rats A Hero has it Ember Hero skill Lantern Swing (one of several)");
        assertThat(words("Equipment_Rod")).contains("Sells for Not known").containsSubsequence("Open in Heroes", "Catches moths, too.");
        assertThat(words("Equipment_Firefly")).contains("It cannot be sold. An empire can have only one.",
                "Profile it comes with your profile, from outside the game").doesNotContain("Sells for");
    }

    @Test
    void aPopulationSaysWhatItEatsAndWhatEnoughOfThemBring() {
        assertThat(words("Population_Owls")).containsSubsequence("Eats 8 Soup each turn Base food cost 80 Soup",
                "Not every faction feeds them: with the Lantern Guild each eats nothing, with the Owl Court each costs as much Copper instead"
                        + " and with the Reed Folk each turns into Copper.", "+2 Songs",
                "What enough of them bring The numbers count your whole empire.", "With 2 +1 Lamp Cap With 6 (the Lantern Guild: 5) Opens Long Perch")
                .doesNotContain("What it opens");
        assertThat(SearchResult.of(entry("Population_Owls"), facts.of(entry("Population_Owls"))).description()).isEqualTo("+2 Songs. With 2: +1 Lamp Cap. With 6: opens Long Perch. Eats 8 Soup each turn.");
        assertThat(words("Population_Embers")).contains("Eats Not known", "Made by Faction actions Signal Fire").doesNotContain("cost", "enough");
    }

    /** One faction has its people alone, so only its own number is said, and what others feed them is nobody's question. */
    @Test
    void thePopulationOfOneFactionHasTheNumberOfThisFaction() {
        assertThat(words("Population_Wicks")).contains("Eats 4 Soup each turn Base food cost 70 Soup", "With 2 Opens Lamp Post").doesNotContain("Not every");
    }

    @Test
    void aPopulationThatNoFactionBringsSaysTheSame() {
        TestGameFile.change(file, "UPDATE derived_fields SET value = replace(value, 'minorFaction', 'event') WHERE key = 'Population_Owls' AND field = 'sources'");

        assertThat(changed("Population_Owls").description()).contains("With 6: opens Long Perch.", "Eats 8 Soup each turn.");
    }

    @Test
    void whereNobodyEatsItIsNotSaidWhatAPopulationCostsOfFood() {
        TestGameFile.change(file, "INSERT INTO derived_fields (path, field, value) SELECT 'FactionAffinity/Affinity_Lantern.json', field, value "
                + "FROM derived_fields WHERE field = 'gives' AND path = 'FactionAffinity/Affinity_Owl.json'");

        assertThat(changed("Population_Wicks").numbers()).containsExactly(new Facts.Fact("Eats", "5 Copper each turn"));
    }

    /** The facts of a thing after a change of the file. */
    private Facts changed(String key) {
        GameData changed = GameFile.read(file);
        return new AllFacts(changed, addresses).of(Codex.of(changed).find(key).orElseThrow());
    }

    @Test
    void aTechnologySaysItsPriceWhatItOpensAndWhatItGives() {
        assertThat(words("Tech_Rope")).containsSubsequence("Era 1 Field Trade Price from 13 Science",
                "What it opens 3 Build Soup Kitchen Order Dim the Lamps : The army waits in the dark. Converter Wax Works: Turns Labour into candles.",
                "With other technologies Needed by Twin Mirror", "Other ways to get it Trait Born with Rope");
        assertThat(words("Tech_Mirror")).contains("What it gives at once Heroes the choice of 1 of 5, level 2 to 4 Equipment Silver Snuffer",
                "Prerequisite Rope Exclusive with Ground Lens");
        assertThat(words("Tech_Owl")).contains("It can be researched after the quest Afraid of the Dark.", "Dust 7 + 3 × Era", "How to get it Quest");
        assertThat(words("Tech_Wick")).contains("It comes finished, without research.").doesNotContain("Price");
    }

    @Test
    void aDistrictSaysItsPriceItsLevelsAndWhoHasAnotherOne() {
        assertThat(words("District_Post")).containsSubsequence("Era 1 Price from 40 Labour · Copper, by a rule Limit One per Territory",
                "Not for the Reed Folk. Era 2 for the Lantern Guild.", "+4 Copper per Level",
                "Its levels Level 2 Tall Lamp Post with 3 Districts beside it, only for the Lantern Guild with 1 Reed Torch beside it, only for the Owl Court. "
                        + "Not certain: the game's data does not say it +4 Copper Level 3",
                "Where it can stand Beside a wick", "Other versions Reed Folk Reed Torch",
                "Unlocked by Technology Rope (Era 1, only for the Owl Court) and Ground Lens (Era 2, only for the Lantern Guild)");
        assertThat(words("District_Torch")).contains("Other versions In place of Lamp Post");
        assertThat(words("District_HeroDen")).contains("Unlocked by A Hero builds it out of boxes.").doesNotContain("Price");
    }

    @Test
    void anImprovementSaysWhatComesWithItAndAResourceWhoMakesIt() {
        assertThat(words("Improvement_Perch")).contains("Price 65 Labour Limit One per Empire Not for the Reed Folk.", "What comes with it 2 × Drifter",
                "Unlocked by Population Night Owls (step 2)");
        assertThat(words("Resource_Honey")).containsSubsequence("Group Luxury Its extractor 25 Labour · 2 Lamp Oil", "As a Resource Booster: −1 Supper eaten",
                "Who makes it 2 Honey Press 25 Labour · 2 Lamp Oil +1 Night Honey per Level Soup Kitchen Reed Folk +1 Night Honey on Empire", "Tastes of nothing");
        assertThat(words("Resource_Oil")).contains("Pays for 2 Extractors Honey Press Units Beacon").doesNotContain("As a Resource Booster");
        assertThat(words("Extractor_Honey")).contains("Price 25 Labour · 2 Lamp Oil", "What it extracts Night Honey");
    }

    @Test
    void aPathSaysWhatItAsksForAndAGoalWhichPathAsksForIt() {
        assertThat(words("Path_Bright")).contains("What it asks for 2 Clear Sight Research 2 lenses . Good Company Sing with … choirs of your neighbours.");
        assertThat(words("Goal_Lenses")).contains("Which path asks for it Outshine What counts for it Technologies Ground Lens and Twin Mirror");
        assertThat(words("Goal_Torches")).contains("Which path asks for it Outlast What counts for it Buildings 3 × Reed Torch");
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "Unit_Beacon        | Beacon · Lantern Guild Unit | Torchbearer Unit of the Lantern Guild, Era 2: 62 Health, 11 to 14 Damage, Range 6. Evolves into Lighthouse.",
            "Unit_Lighthouse    | Lighthouse · Lantern Guild Unit | Torchbearer Unit of the Lantern Guild: Range 6. Evolves from Beacon.",
            "Unit_Drifter       | Drifter · Unit | Torchbearer Unit: 17 Health, 1 to 23 Damage, Range 1. Hand Mirror.",
            "Hero_Ember         | Ember · Lantern Guild Hero | Lamplighter of the Lantern Guild. In the Council, as Keeper of the Oil: +5 Warm Nights. +3 Copper on Reed Torch. −10% Soup consumption.",
            "Equipment_Snuffer  | Silver Snuffer · Equipment | Uncommon one-handed weapon for Lamplighters: +10 Defense, +2 Strength. Ability: Blinding Glare. Sells for 50 Dust.",
            "Tech_Rope          | Rope · Technology, Era 1 | Technology of Era 1, Trade, from 13 Science. Opens Soup Kitchen, Wax Works and Dim the Lamps.",
            "Tech_Mirror        | Twin Mirror · Technology, Era 3 | Lantern Guild Technology of Era 3, Shutters, from 57 Science. Gives 1 of 5 Heroes and Silver Snuffer. Strangers offer to carry the lamp.",
            "Improvement_Perch  | Long Perch · Improvement | Improvement. Comes with 2 × Drifter. Not for the Reed Folk. Price: 65 Labour.",
            "Improvement_Soup   | Soup Kitchen · Improvement | −1 Supper eaten. +2 Songs. Era 1, not for the Reed Folk. Price: 80 Labour.",
            "Resource_Oil       | Lamp Oil · Resource | Strategic resource. Pays for 1 Extractor and 1 Unit.",
            "Path_Bright        | Outshine · Path to victory | Let them see it from afar. It asks for Clear Sight and Good Company."})
    void aSearchShowsNumbersBeforeTheTale(String key, String title, String description) {
        assertThat(SearchResult.of(entry(key), facts.of(entry(key)))).isEqualTo(new SearchResult(title + " | Endless Legend 2", description));
    }

    @Test
    void whomSomethingIsForIsSaidInAsFewNamesAsPossible() {
        var forWhom = new ForWhom(List.of(REED, OWLS, GUILD));

        assertThat(forWhom.words(List.of())).isEmpty();
        assertThat(forWhom.words(List.of(GUILD, REED, OWLS))).isEmpty();
        assertThat(forWhom.words(List.of(REED, OWLS))).contains("not for the Lantern Guild");
        assertThat(forWhom.words(List.of(OWLS))).contains("only for the Owl Court");
        assertThat(forWhom.among(List.of(REED, OWLS)).words(List.of(REED, OWLS))).isEmpty();
        assertThat(forWhom.among(List.of(REED)).words(List.of(REED, OWLS))).contains("only for the Reed Folk and the Owl Court");
    }

    @Test
    void aChanceIsInPercentAndNoneIsNotZero() {
        assertThat(FightNumbers.critical(0)).isEqualTo("None");
        assertThat(FightNumbers.critical(0.05)).isEqualTo("5%");
        assertThat(FightNumbers.critical(0.125)).isEqualTo("12.5%");
        assertThat(FightNumbers.damage(8, 8)).isEqualTo("8");
    }
}
