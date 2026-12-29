package ewshop.gamefile;

import static java.util.stream.Collectors.joining;
import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.EffectLine;
import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.domain.faction.BuildingRow;
import ewshop.domain.faction.CustomFaction;
import ewshop.domain.faction.CustomFaction.Choice;
import ewshop.domain.faction.CustomFaction.Why;
import ewshop.domain.faction.MajorFaction;
import ewshop.domain.faction.TechnologyRow;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Stream;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIf;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

/** What a player can put a faction together from, in Atelier's real file: on a developer's machine only: the file is private. */
@EnabledIf("theRealFileIsHere")
class RealCustomFactionTest {
    private static final Path FILE = Path.of("../local-data/game-data.sqlite");

    /** Of a trait, of the one that it stands for, and of an affinity. */
    private static final String APPLIED = """
            WITH thing AS (
                SELECT path, path AS source FROM records WHERE category LIKE 'FactionTrait%' OR category LIKE 'FactionAffinity%'
                UNION SELECT path, to_path FROM derived_links WHERE field = 'gives' AND path LIKE 'FactionTrait%' AND to_category LIKE 'FactionTrait%')
            SELECT thing.path, coalesce(line.value ->> '$.words', line.value ->> '$.text') AS words
            FROM thing JOIN edges effect ON effect.from_path = thing.source
            JOIN derived_fields lines ON lines.path = effect.to_path AND lines.field = 'tooltipLines', json_each(lines.value) line
            WHERE effect.proof = 'proven' AND effect.json_pointer LIKE '/serializationData/%' AND words IS NOT NULL
            """;

    /** Also looked at one by one. The page of the faction has the sums with its actions and prices, in plain words. */
    private static final String[] AN_AFFINITY_SAYS_IN_OTHER_WORDS = {
            "Aspects: +0 Dust to build a Coral Spore",
            // The game marks its words for this as a draft. What it says about Coral is that one can walk on water with it.
            "Aspects: +1 Naval Movement Points per Movement Points on Unit",
            "Kin of Sheredyn: +(Chosen - number max of Chosen) Chosen above the cap",
            "Kin of Sheredyn: ×(1 + (the larger of 0 and Chosen above the cap)) Dust Upkeep on Chosen",
            "Last Lords: +(1.5 - Population Buyout Cost) Food To Dust Population Cost Conversion Rate in every City and Camp of the empire",
            "Last Lords: -1 Dust per Dust consumption on City", "Last Lords: Food ×0 on the tile of every District of the empire",
            "Necrophage: City Cap at most 1", "Order of Zelevas: +(Chosen - number max of Chosen) Chosen above the cap",
            "Order of Zelevas: ×(1 + (the larger of 0 and Chosen above the cap)) Dust Upkeep on Chosen", "Severed Claws: City Cap at most 1",
            "Tahuks: +(1 - 0.2 × Holy Oculum level) Percentage chance of Rift creation when Geodissection is performed.",
            "Tahuks: +(5 + 5 × Holy Oculum level) Eternal Sunshine Duration"};

    /** Looked at one by one. When a new version of the game brings another, see whether a line of the trait says it. */
    private static final String[] SAID_IN_OTHER_WORDS = {
            "Alchemist: +10 Dust on Extractor", "Alchemist: +100 Science if Active Resource Boosters", "Alchemist: -25% on Resource Booster Cost.",
            "Aquaphobic: -100% Approval on Tile adjacent to River or Lake Tiles", "Aquaphobic: -100% Dust on Tile adjacent to River or Lake Tiles",
            "Aquaphobic: -100% Food on Tile adjacent to River or Lake Tiles", "Aquaphobic: -100% Industry on Tile adjacent to River or Lake Tiles",
            "Aquaphobic: -100% Influence on Tile adjacent to River or Lake Tiles",
            "Aquaphobic: -100% Science on Tile adjacent to River or Lake Tiles",
            "Dust Healing: +((Health - share of Health left × Health) × Dust to healing costs of missing Health) Dust cost to heal a unit on every Unit of the empire",
            "Dust Healing: Health Regeneration ×0 on every Unit in the empire's armies",
            "Inhospitable: -(8 × (level of the District - 1)) Food Required for Population Growth on Communal Habitation Districts",
            "Inhospitable: -8 Food Required for Population Growth on Communal Habitation Districts",
            "Insectoid Society: +(1 ÷ 3) Any Population granted as a reward will be converted to Corpses at this rate.",
            "Insectoid Society: +(1 ÷ 3) Any Population granted as a reward will be converted to Dust at this rate.",
            "Martial Builders: +25 District Fortification per District Level on District", "Military Drills: +100% Dust Upkeep on Unit",
            "Military Drills: -50% Specialization Cost on Unit", "Military Expenditures: +100% Industry cost on Farms Districts",
            "Military Expenditures: -50% Industry cost on Military Districts", "Queen's City: +(level of the District - 1) Corpses on City Hall",
            "Queen's City: +(level of the District - 1) Corpses on Ministry", "Queen's City: +1 Artisans slot on City",
            "Queen's City: +1 Corpses on City Hall", "Queen's City: +1 Corpses on Ministry", "Queen's City: +1 Scribes slot on City",
            "Relic Seekers: Science ×0 for every group of Population in the empire's Cities", "Relic Seekers: Science ×0 in every City of the empire",
            "Relic Seekers: Science ×0 on every District in the empire's Cities", "Religious Fervor: +2 Influence on Districts at least level 2",
            "Religious Fervor: This faction cannot build Forum Districts.", "Riders of the Citadel: +1 Sentinel Unit on Military Districts",
            "Sacrifice for the Hive: -6 District Industry Cost per Population on City", "Sterile: -100% Food consumption on Foreign Population",
            "Storm Cursed: +25% cost on all Constructibles if active Monsoon", "Suburban Dream: +1000 attachable Territory on City",
            "Trade War: +10 Health on non-Hero Unit per Trading Post", "Warrior Honor: +3 Approval per District Level on Military Districts"};

    private record Applied(String path, String words) {}

    private static CustomFaction custom;
    private static List<Choice> traits;
    private static List<MajorFaction> factions;

    static boolean theRealFileIsHere() {
        return Files.exists(FILE);
    }

    @BeforeAll
    static void readTheGame() {
        var game = GameFile.read(FILE);
        custom = game.customFaction();
        factions = game.majorFactions();
        traits = custom.groups().stream().flatMap(group -> group.traits().stream()).toList();
    }

    @Test
    void everythingThatTheGameOffersIsThere() {
        assertThat(custom.points()).isEqualTo(100);
        assertThat(custom.affinities()).hasSize(8).allMatch(one -> one.points() >= 10 && one.points() <= 20 && one.text().isPresent());
        assertThat(custom.rosters()).hasSize(8).allMatch(one -> one.points() == 10);
        assertThat(custom.battleAffinities()).hasSize(10).allMatch(one -> one.points() == 10);
        assertThat(custom.battleAffinities()).filteredOn(one -> one.faction().isEmpty()).hasSize(2);
        assertThat(custom.peoples()).hasSize(25).allMatch(one -> one.points() == 0 && !one.effects().isEmpty());
        assertThat(custom.peoples()).filteredOn(one -> one.faction().isEmpty()).extracting(one -> one.ref().name())
                .containsExactly("Inferior Imitation");
        assertThat(custom.leaders()).hasSize(8).allMatch(one -> one.faction().isPresent());
        assertThat(custom.noQuests()).isPresent();
        assertThat(custom.groups()).hasSize(13).filteredOn(group -> group.faction().isPresent()).hasSize(8);
        assertThat(traits).hasSize(68);
        assertThat(custom.forTheComputer()).hasSize(12).doesNotContainAnyElementsOf(traits.stream().map(one -> one.trait().ref()).toList());
    }

    @Test
    void whatCannotGoTogetherSaysSoOnBothSides() {
        assertThat(traits).allSatisfy(one -> assertThat(one.notWith())
                .allSatisfy(other -> assertThat(trait(other.name()).notWith()).contains(one.trait().ref())));
        int betweenTraits = traits.stream().mapToInt(one -> one.notWith().size()).sum() / 2;
        assertThat(betweenTraits + traits.stream().mapToInt(one -> one.notWithAffinity().size()).sum()).isEqualTo(24);
        assertThat(trait("Serfdom").notWithAffinity()).extracting(CustomFaction.ShutOut::why).containsOnly(Why.ALREADY_YOURS);
        assertThat(trait("Fencing").notWithAffinity()).extracting(CustomFaction.ShutOut::why).containsOnly(Why.NEVER);
        assertThat(trait("Stonework").notWithAffinity()).hasSize(7).allMatch(one -> one.era().equals(Optional.of(2)));
        assertThat(ownVersionsOf("Stonework")).containsExactly("Necrophage");
        assertThat(ownVersionsOf("Workshop")).containsExactly("Necrophage", "Sandshapers");
        assertThat(ownVersionsOf("Civil Order")).containsExactly("Last Lords");
        assertThat(ownVersionsOf("Scientific Charter")).isEmpty();
    }

    private static List<String> ownVersionsOf(String technology) {
        return trait(technology).notWithAffinity().stream().filter(one -> one.why() == Why.OWN_VERSION).map(one -> one.affinity().name()).toList();
    }

    /** What the game's own lines leave out or say wrongly. */
    @Test
    void aTraitSaysAllThatItDoes() {
        assertThat(lines("Thick Skulls")).anyMatch(line -> line.contains("50%") && line.contains("Science"));
        assertThat(lines("Sheer Brute Strength")).anyMatch(line -> line.endsWith("on Heroes"));
        assertThat(lines("Trade War")).anyMatch(line -> line.contains("5%"));
        assertThat(lines("Cleansing Fire")).contains("+20 Influence per Era");
        assertThat(lines("Council Clergy Seat")).noneMatch(line -> line.contains("Quest")).anyMatch(line -> line.contains("once you have"));
        assertThat(lines("Emotional Intelligence")).anyMatch(line -> line.contains("Declarations"));
        assertThat(lines("Insectoid Society")).filteredOn(line -> line.endsWith("at this rate: 1\u00a0÷\u00a03")).hasSize(2);
        assertThat(lines("Riders of the Citadel")).noneMatch(line -> line.startsWith("+1"));
        // It stands for the trait that the Last Lords begin with, and only gives that one.
        assertThat(lines("Serfdom")).hasSize(4).anyMatch(line -> line.startsWith("+20 ") && line.contains("Rebellion"))
                .anyMatch(line -> line.startsWith("+50 ")).anyMatch(line -> line.startsWith("+5 "));
        assertThat(traits).filteredOn(one -> one.trait().text().isEmpty() && one.trait().effects().isEmpty()).isEmpty();
    }

    @Test
    void aTraitSaysWhatItTakesAway() {
        assertThat(trait("Ever Fighting").closes()).hasSize(8);
        assertThat(trait("Barter System").closes()).extracting(one -> one.thing().name()).containsExactlyInAnyOrder("Merchant's House", "Currency");
        assertThat(trait("Scientific Charter").closes()).isEmpty();
        assertThat(trait("Devour the Land").closes()).singleElement()
                .satisfies(one -> assertThat(one.onlyFor()).extracting(Ref::name).containsExactly("Sandshapers"));
    }

    @Test
    void aTraitThatOnlySaysThatItClosesSomethingIsKnown() {
        assertThat(traits).filteredOn(one -> !one.onlySaid().isEmpty()).singleElement().satisfies(one -> {
            assertThat(one.trait().ref().name()).isEqualTo("Religious Fervor");
            assertThat(one.onlySaid().getFirst().closedFor()).extracting(Ref::name).containsExactly("Kin of Sheredyn");
            assertThat(one.trait().effects()).singleElement().satisfies(line -> assertThat(line.words()).contains("Influence on Districts"));
        });
    }

    @Test
    void whatNoLineSaysOfItsTechnologyIsThere() {
        assertThat(traits).filteredOn(one -> one.technology().isPresent()).extracting(one -> one.trait().ref().name())
                .containsExactly("Civil Order", "Scientific Charter");
        assertThat(trait("Civil Order").technology().orElseThrow().unlocks()).extracting(Ref::name).containsExactly("Traveler's Shrine");
        assertThat(trait("Civil Order").technology().orElseThrow().effects()).hasSize(2);
        assertThat(trait("Scientific Charter").technology().orElseThrow().effects()).singleElement()
                .satisfies(line -> assertThat(line.words()).contains("Curiosities"));
    }

    /** What the game applies, and what the site says: in the same words, or in those of the list above. */
    @Test
    void noAppliedEffectOfATraitGetsLost() {
        List<String> notInTheSameWords = applied().flatMap(one -> traits.stream()
                .filter(choice -> one.path.endsWith("/" + choice.trait().ref().key() + ".json"))
                .filter(choice -> lines(choice).stream().noneMatch(line -> line.contains(one.words)))
                .map(choice -> choice.trait().ref().name() + ": " + one.words)).distinct().toList();

        assertThat(notInTheSameWords).containsExactlyInAnyOrder(SAID_IN_OTHER_WORDS);
    }

    @Test
    void noAppliedEffectOfAnAffinityGetsLost() {
        List<String> notInTheSameWords = applied().flatMap(one -> custom.affinities().stream()
                .filter(affinity -> one.path.endsWith("/" + affinity.faction().key().replace("Faction_", "FactionAffinity_") + ".json"))
                .filter(affinity -> affinity.effects().stream().noneMatch(line -> line.words().contains(one.words)))
                .map(affinity -> affinity.faction().name() + ": " + one.words)).distinct().toList();

        assertThat(notInTheSameWords).containsExactlyInAnyOrder(AN_AFFINITY_SAYS_IN_OTHER_WORDS);
        assertThat(linesOfAffinity("Severed Claws")).contains("The Severed Claws can only have one City.").noneMatch(line -> line.contains("City Cap"));
        assertThat(linesOfAffinity("Last Lords")).contains("Last Lords are unable to see, produce or use Food.").noneMatch(line -> line.contains("×0"));
        assertThat(linesOfAffinity("Kin of Sheredyn")).contains("+100% Dust Upkeep on Chosen for each Chosen above the cap");
        assertThat(linesOfAffinity("Order of Zelevas")).contains("+100% Dust Upkeep on Chosen for each Chosen above the cap");
        assertThat(custom.affinities()).flatExtracting(CustomFaction.Affinity::effects).extracting(EffectLine::words)
                .noneMatch(line -> line.startsWith("+(") || line.contains("consumption on"));
    }

    /** Looked up by hand: the affinity has a flag and nothing that gives a Unit or a Population, and the two traits have it. */
    @Test
    void whatTheSeveredClawsGetFromVillagesComesFromTwoTraits() {
        assertThat(giving("GetPopulationFromVillages")).containsExactly("FactionTrait_AlternateNecrophage_Trait03");
        assertThat(giving("FactionTrait_AlternateNecrophage_Trait_EmpireEventEffect_02")).containsExactly("FactionTrait_AlternateNecrophage_Trait02");
        assertThat(giving("QueenAndBurrows")).contains("FactionAffinity_AlternateNecrophage", "FactionAffinity_Necrophage");
        assertThat(linesOfAffinity("Severed Claws")).anyMatch(line -> line.contains("free Unit") && line.contains("free Population"));
        assertThat(linesOfAffinity("Necrophage")).noneMatch(line -> line.contains("free Unit"));
        assertThat(lines("Fight or Die")).anyMatch(line -> line.contains("free Unit"));

        assertThat(affinity("Severed Claws").remark().orElseThrow().stream().flatMap(piece -> piece.link().stream()))
                .containsExactly(trait("Fight or Die").trait().ref(), trait("Sterile").trait().ref());
        assertThat(custom.affinities()).filteredOn(one -> one.remark().isPresent()).hasSize(1);
    }

    /** The keys of the traits and affinities that have it. */
    private static List<String> giving(String what) {
        return JdbcClient.create(new DriverManagerDataSource("jdbc:sqlite:" + FILE)).sql("""
                SELECT DISTINCT replace(substr(path, instr(path, '/') + 1), '.json', '') FROM derived_fields
                WHERE field = 'gives' AND path LIKE 'Faction%' AND value LIKE '%"' || ? || '"%' ORDER BY 1""").param(what).query(String.class).list();
    }

    /** Added up as the page does it. Three traits of the Tahuks cannot be bought, so they are far below the 100. */
    @Test
    void theFactionsOfTheGameCostAboutAsMuchAsAPlayerHas() {
        assertThat(custom.affinities()).extracting(affinity -> affinity.faction().name() + " " + (affinity.points()
                + custom.rosters().getFirst().points() + custom.battleAffinities().getFirst().points()
                + traits.stream().filter(one -> one.factions().contains(affinity.faction()))
                        .filter(one -> one.notWithAffinity().stream().noneMatch(other -> other.affinity().equals(affinity.faction())))
                        .mapToInt(Choice::points).sum())).containsExactly("Aspects 115", "Kin of Sheredyn 100", "Last Lords 100", "Necrophage 105",
                "Order of Zelevas 95", "Sandshapers 100", "Severed Claws 125", "Tahuks 70");
    }

    /** The page of the faction says the same from the other side. The rest comes with a trait that can be bought, the Units or a quest. */
    @Test
    void whatAnAffinityOpensAndClosesIsWhatItsFactionHasAndLacks() {
        assertThat(custom.affinities()).allSatisfy(affinity -> {
            MajorFaction faction = factions.stream().filter(one -> one.ref().equals(affinity.faction())).findFirst().orElseThrow();
            Stream<Ref> own = Stream.concat(faction.technologies().stream().filter(one -> one.forOthers().isEmpty()).map(TechnologyRow::ref),
                    faction.buildings().stream().filter(one -> one.forOthers().isEmpty()).map(BuildingRow::ref));
            List<Ref> lacks = Stream.concat(faction.cannotHave().technologies().stream(), faction.cannotHave().buildings().stream()).toList();
            List<Ref> itsTraits = faction.traits().stream().map(MajorFaction.Trait::ref).toList();
            Stream<Ref> closedByThem = traits.stream().filter(one -> itsTraits.contains(one.trait().ref()))
                    .flatMap(one -> one.closes().stream()).map(CustomFaction.Closed::thing);

            assertThat(own.toList()).containsAll(constructible(affinity.opens()));
            // What a trait opens on another way is not lost for a faction that begins with the trait.
            List<Ref> closed = affinity.closes().stream().filter(lost -> lost.unless().isEmpty()).map(CustomFaction.Lost::thing).toList();
            assertThat(lacks).containsAll(constructible(closed));
            assertThat(Stream.concat(closed.stream(), closedByThem).toList()).containsAll(lacks);
        });
        assertThat(affinity("Last Lords").opens()).extracting(Ref::name).contains("Lord's Estate", "Feudalism");
        assertThat(affinity("Last Lords").closes()).hasSize(17);
        assertThat(affinity("Aspects").opens()).extracting(Ref::name).contains("Embrace Symbiosis", "Share Coral Exploitation");
        assertThat(affinity("Severed Claws").closes()).extracting(lost -> lost.thing().name()).contains("Unjustified War", "Foreign Affairs");
        assertThat(affinity("Tahuks").opens()).extracting(Ref::name).contains("Holy Oculum", "Geodissection");
        assertThat(affinity("Tahuks").closes()).isEmpty();
        assertThat(affinity("Order of Zelevas").closes()).isEmpty();
    }

    @Test
    void anAffinitySaysWhatAPlayerGoesWithout() {
        for (String faction : List.of("Severed Claws", "Necrophage")) {
            List<CustomFaction.Lost> closes = affinity(faction).closes();
            assertThat(closes).filteredOn(lost -> lost.era().isPresent())
                    .extracting(lost -> lost.thing().name() + ", Era " + lost.era().orElseThrow() + ": "
                            + lost.effects().stream().map(EffectLine::words).collect(joining(", ")))
                    .containsExactly("Civic Oversight I, Era 2: +1 attachable Territory on City", "Civic Oversight II, Era 3: +1 City Cap",
                            "Civic Oversight III, Era 4: +1 City Cap, +1 attachable Territory on City", "Civic Oversight IV, Era 5: +1 City Cap");
            assertThat(closes).filteredOn(lost -> lost.thing().kind() == Kind.TREATY).singleElement()
                    .satisfies(lost -> assertThat(lost.instead()).singleElement().satisfies(left -> {
                        assertThat(left.treaty().name()).isEqualTo("Justified War");
                        assertThat(left.words()).startsWith("Only if your public opinion").contains("Ever Fighting");
                    }));
        }
        assertThat(custom.affinities().stream().flatMap(one -> one.closes().stream()).filter(lost -> !lost.unless().isEmpty())).singleElement()
                .satisfies(lost -> {
                    assertThat(lost.thing().name()).isEqualTo("Quarry Oversight");
                    assertThat(lost.unless()).extracting(Ref::name).containsExactly("Barter System");
                });
    }

    @Test
    void anAffinitySaysWhichActionsItUnlocks() {
        assertThat(custom.affinities()).filteredOn(one -> !actions(one).isEmpty())
                .extracting(one -> one.faction().name() + ": " + String.join(", ", actions(one)))
                .containsExactly("Aspects: Build Coral Spore", "Last Lords: Population Buyout", "Necrophage: Build Burrow, Feed the Masses",
                        "Sandshapers: Raise Ruin", "Severed Claws: Build Burrow");
    }

    private static List<String> actions(CustomFaction.Affinity affinity) {
        return affinity.opens().stream().filter(one -> one.key().startsWith("ActionType")).map(Ref::name).toList();
    }

    private static List<Ref> constructible(List<Ref> things) {
        return things.stream().filter(one -> Set.of(Kind.TECHNOLOGY, Kind.DISTRICT, Kind.IMPROVEMENT).contains(one.kind())).toList();
    }

    private static CustomFaction.Affinity affinity(String faction) {
        return custom.affinities().stream().filter(one -> one.faction().name().equals(faction)).findFirst().orElseThrow();
    }

    private static List<String> linesOfAffinity(String faction) {
        return affinity(faction).effects().stream().map(line -> line.words().replaceAll("\\s+", " ").strip()).toList();
    }

    private static Stream<Applied> applied() {
        return JdbcClient.create(new DriverManagerDataSource("jdbc:sqlite:" + FILE)).sql(APPLIED).query(Applied.class).list().stream()
                .map(one -> new Applied(one.path, one.words.replaceAll("<[^>]*>|\\[[^]]*]", "").replaceAll("\\s+", " ").strip()));
    }

    private static Choice trait(String name) {
        return traits.stream().filter(one -> one.trait().ref().name().equals(name)).findFirst().orElseThrow();
    }

    /** Those of the tooltip, and what is right instead. */
    private static List<String> lines(String trait) {
        return lines(trait(trait));
    }

    private static List<String> lines(Choice trait) {
        return trait.trait().effects().stream()
                .flatMap(line -> Stream.concat(Stream.of(line.words()), line.really().stream().map(EffectLine.Amount::amount))).toList();
    }
}
