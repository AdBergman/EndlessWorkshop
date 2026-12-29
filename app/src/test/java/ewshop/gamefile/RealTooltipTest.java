package ewshop.gamefile;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toCollection;
import static java.util.stream.Collectors.toSet;
import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.EffectLine;
import ewshop.domain.GameData;
import ewshop.domain.Thing;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.regex.MatchResult;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.junit.jupiter.api.condition.EnabledIf;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

/**
 * Where the numbers of a tooltip are not those of the rule behind it. The game's people write tooltips by hand, so a new version of the game
 * can bring new ones, and mend old ones. Then a name is missing here or too many: look at the thing in the game, and change the list.
 */
@EnabledIf("theRealFileIsHere")
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class RealTooltipTest {
    private static final Path FILE = Path.of("../local-data/game-data.sqlite");

    /** The site says the amount of the rule, and the one of the tooltip small below it. */
    private static final String[] CORRECTED = {
            "ability Arrow Rain I", "ability Blood Mending I", "ability Blood Mending II", "ability Dust Burst", "ability Enervating Crystal Power",
            "ability Force Lance", "ability Hurricane of Steel", "ability Hymn of Cynosure Power", "ability Lashing Blow", "ability Leeching Strike I",
            "ability Leeching Strike II", "ability Lullaby of the Stone", "ability Molecular Strengthening II", "ability Paragon of Assault",
            "ability Ram's Charge", "ability Sharp Defense", "ability Shield Shockwave II", "ability Shield Up I", "ability Shield Up II",
            "ability Shield Up III", "ability Siege Engineer", "ability Stoic Stature", "ability Sudden Birth", "ability The Call of Fate",
            "ability Ultimate Rampart", "ability Vigorous Defense", "heroSkill Lashing Blow", "heroSkill Paragon of Assault", "heroSkill Ram's Charge",
            "heroSkill Siege Engineer", "heroSkill The Call of Fate", "status Blinded", "status Exhausted", "status Rock Hard", "trait Emotional Intelligence",
            "trait National Preferences", "trait Queen's City", "trait Sacrifice for the Hive", "treaty Coral Siphon",
            "treaty Share Coral Exploitation"};

    /**
     * Looked at one by one. Most are right in other words: "reduced by 25%" is the rule's -25%, "equal to 50%" is a half, "to 100%" is "at least 1",
     * "loses 100%" is "×0", and the line of Damaged is the range of a formula. Guiding Light and Line of Duty have the right amount in a line of
     * their own. For the others the file has no rule in words that could be compared: the Defense of a Tile, the Science that Relic Seekers begin
     * with, the Districts of Warrior Honor, the damage of Trade War, the Population of Sterile and what Juggernaut adds against a Hero.
     */
    private static final String[] NOT_CORRECTED = {
            "ability Blossom I", "ability Blossom II", "ability Damaging Defense", "ability Guiding Light", "ability Juggernaut", "ability Line of Duty",
            "ability Offensive Defense", "ability Righteous Wrath", "ability Strong Defenses", "pointOfInterest Copper Trees",
            "pointOfInterest Fiber Spines", "pointOfInterest Gourd Bush", "pointOfInterest Plasma Trees", "pointOfInterest Scythe Ants",
            "pointOfInterest Stunted Copse", "status Cumbersome", "status Damaged", "status Experience Loss", "status Indestructible",
            "terrain Dense Forest", "terrain Dust Forest", "terrain Forest", "terrain Grove", "terrain Lattice Forest", "trait Alchemist",
            "trait Military Drills", "trait Military Expenditures", "trait Relic Seekers", "trait Sterile", "trait Trade War", "trait Warrior Honor"};

    /**
     * The text promises a status, and no effect adds it. Triumphant Roar has one in the file that the ability does not name. Not here is what
     * nobody has, such as Confusing Strike. An amount in words, "reduced by half", and any other promise than a status is not compared.
     * The rules of Cumbersome end it at another time, and a charge of Cavalry does something else than its text says.
     */
    private static final String[] WITHOUT_AN_EFFECT = {
            "ability Power Thrust I: Applies Slowed I", "ability Power Thrust II: Applies Slowed I", "ability Power Thrust III: Applies Slowed I",
            "ability Ruination Punch: Applies Slowed I to targeted Units",
            "ability Triumphant Roar: When eliminating a Unit: Applies Berserker to adjacent friendly Units",
            "heroSkill Triumphant Roar: When eliminating a Unit: Applies Berserker to adjacent friendly Units",
            "status Cumbersome: When Battle Round ends: Removes Cumbersome", "unitClass Cavalry: Adds 30% Critical Chance"};

    /** Every number in a tooltip that a person wrote, beside every line that Atelier made of the effects of the same record. */
    private static final String BOTH = """
            SELECT record.key AS key, own.value ->> '$.text' AS tooltip, coalesce(rule.value ->> '$.words', rule.value ->> '$.text') AS rule
            FROM derived_fields display
            JOIN derived_fields record ON record.path = display.path AND record.field = 'recordKind'
            JOIN derived_fields mapper ON mapper.path = display.value ->> '$.mapper' AND mapper.field = 'tooltipLines'
            JOIN json_each(mapper.value) own ON own.value ->> '$.kind' = 'mapperLine' AND own.value ->> '$.state' = 'rendered'
                AND own.value ->> '$.shownIn' IS NULL
            JOIN edges ON edges.from_path = display.path AND edges.proof = 'proven'
            JOIN derived_fields effect ON effect.path = edges.to_path AND effect.field = 'tooltipLines' AND effect.path <> mapper.path
            JOIN json_each(effect.value) rule ON rule.value ->> '$.kind' IN ('propertyEffect', 'costModifier', 'synergyEffect')
            WHERE display.field = 'displayText'
            """;
    private static final Pattern MARK = Pattern.compile("\\[\\w+]|<[^>]*>");
    private static final Pattern NUMBER = Pattern.compile("([+-]?) ?(\\d+(?:\\.\\d+)?%?)");
    private static final Pattern LESS = Pattern.compile("^\\W*(Loses|Lose|Reduces|Removes)\\b");

    private record Both(String key, String tooltip, String rule) {}

    private GameData game;
    private Map<Thing, Set<String>> notInTheRule;

    static boolean theRealFileIsHere() {
        return Files.exists(FILE);
    }

    @BeforeAll
    void read() {
        game = GameFile.read(FILE);
        var export = new Export(JdbcClient.create(new DriverManagerDataSource("jdbc:sqlite:file:" + FILE + "?immutable=1&open_mode=1")), new BadRecords());
        Map<String, Map<String, Set<String>>> all = export.sql(BOTH).query(Both.class).stream().filter(both -> both.tooltip != null && both.rule != null)
                .collect(groupingBy(Both::key, groupingBy(Both::tooltip, mapping(Both::rule, toSet()))));
        notInTheRule = all.entrySet().stream().filter(one -> game.things().find(one.getKey()).isPresent())
                .collect(Collectors.toMap(one -> game.things().find(one.getKey()).orElseThrow(), one -> one.getValue().entrySet().stream()
                        .filter(line -> !numbersOf(line.getValue()).containsAll(numbersOf(Set.of(line.getKey())))).map(Map.Entry::getKey).collect(toSet())));
        notInTheRule.values().removeIf(Set::isEmpty);
    }

    private static Set<String> numbersOf(Set<String> lines) {
        return lines.stream().map(line -> MARK.matcher(line).replaceAll("")).flatMap(line -> NUMBER.matcher(line).results()
                .map(number -> (LESS.matcher(line).find() ? "-" : sign(number)) + number.group(2))).collect(toSet());
    }

    private static String sign(MatchResult number) {
        return number.group(1).equals("-") ? "-" : "+";
    }

    @Test
    void theOnesThatDiffer() {
        Set<String> corrected = namesOf(game.things().byKey().values().stream().filter(thing -> isCorrected(thing.effects())));
        Set<String> open = namesOf(notInTheRule.keySet().stream().filter(thing -> !isCorrected(thing.effects())));
        System.out.printf("tooltips against their rules: %d corrected %s, %d to look at %s%n", corrected.size(), corrected, open.size(), open);

        assertThat(corrected).containsExactly(CORRECTED);
        assertThat(open).containsExactly(NOT_CORRECTED);
    }

    @Test
    void theStatusesThatAreOnlyPromised() {
        Set<String> promised = game.things().byKey().values().stream().filter(thing -> thing.never().stream().anyMatch(EffectLine::noSuchEffect))
                .map(thing -> thing.ref().kind() + " " + thing.ref().name() + ": " + thing.never().stream().filter(EffectLine::noSuchEffect)
                        .map(EffectLine::words).collect(Collectors.joining(" "))).collect(toCollection(TreeSet::new));

        assertThat(promised).containsExactly(WITHOUT_AN_EFFECT);
    }

    /** The game's words around such a formula can change, and then nobody would notice that players see it again. */
    @Test
    void everyFormulaThatHasASentenceIsOne() {
        List<EffectLine> lines = Stream.concat(game.things().byKey().values().stream().flatMap(thing -> thing.effects().stream()),
                game.approval().losses().stream().flatMap(loss -> loss.lines().stream())).toList();

        assertThat(lines).extracting(EffectLine::words).noneMatch(words -> words.contains("the larger of 1 and") || words.contains("what lessens this loss"));
        assertThat(lines).anyMatch(line -> line.formula().isPresent()).anyMatch(line -> line.words().startsWith("The attacker recovers"));
    }

    private static Set<String> namesOf(Stream<Thing> things) {
        return things.map(thing -> thing.ref().kind() + " " + thing.ref().name()).collect(toCollection(TreeSet::new));
    }

    private static boolean isCorrected(List<EffectLine> lines) {
        return lines.stream().anyMatch(line -> line.really().filter(amount -> !amount.leftOpen()).isPresent());
    }
}
