package ewshop.gamefile;

import ewshop.domain.Cities;
import ewshop.domain.Equipment;
import ewshop.domain.Fight;
import ewshop.domain.GameData;
import ewshop.domain.GameVersion;
import ewshop.domain.HeroRules;
import ewshop.domain.Heroes;
import ewshop.domain.Technologies;
import ewshop.domain.Technologies.EraStart;
import ewshop.domain.Things;
import ewshop.domain.Units;
import ewshop.domain.Winning;
import ewshop.domain.Winning.Difficulty;
import ewshop.domain.faction.MajorFaction;
import ewshop.domain.faction.MinorFaction;
import ewshop.domain.faction.MinorFaction.Way;
import ewshop.domain.faction.WinningOver;
import ewshop.domain.quest.Quests;
import ewshop.gamefile.ApprovalCauseReader.Causes;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Stream;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.SingleConnectionDataSource;

/** Atelier's export, a SQLite file. It is read completely at the start and then closed. */
public final class GameFile {
    /** {@code open_mode=1} opens read-only and fails on a missing file. {@code immutable=1} skips all locking. */
    private static final String OPTIONS = "?immutable=1&open_mode=1&mmap_size=402653184";

    private GameFile() {}

    public static GameData read(Path file) {
        if (!Files.isRegularFile(file)) {
            throw new IllegalStateException("There is no game data file at " + file.toAbsolutePath()
                    + ". Set ewshop.game-data-file; the README says where to get it.");
        }
        try (var connection = DriverManager.getConnection("jdbc:sqlite:file:" + file + OPTIONS)) {
            return read(JdbcClient.create(new SingleConnectionDataSource(connection, true)));
        } catch (SQLException | DataAccessException e) {
            throw new IllegalStateException("This is not a game data file of Atelier, or it is damaged: " + file.toAbsolutePath(), e);
        }
    }

    private static GameData read(JdbcClient database) {
        database.sql("SELECT 1 FROM manifest, texts, tokens, records, derived_fields, derived_links, edges, names LIMIT 0").query().listOfRows();
        var bad = new BadRecords();
        var export = new Export(database, bad);
        export.hideWhatIsNoJson();
        Stream.of(Conditions.SENTENCES, TerritoryWords.SENTENCES, OutcomeReader.SENTENCES)
                .forEach(sentences -> export.reportLost(sentences, "questFlow", "narrativeEvent"));
        export.reportLost(GainOrLoss.WORDS, "tooltipLines");
        Map<String, Token> tokens = Token.read(export);
        var catalogue = new Catalogue(export, new RichText(tokens, Map.of()));
        var texts = new RichText(tokens, catalogue.byKey());
        var factions = new Factions(export, catalogue);
        var spoken = new SpokenTexts(export, texts);
        var flows = new QuestFlows(export, catalogue, spoken);
        Map<String, EventFlow> events = export.field("narrativeEvent", EventFlow.class);
        var sources = new SourceReader(export, catalogue, texts, factions, flows, new EventAnswers(events, spoken));
        var yields = new YieldReader(tokens, catalogue.byKey());
        var effects = new EffectReader(export, catalogue, texts, yields);
        var levels = new Levels(export);
        Things things = new ThingReader(export, catalogue, texts, sources, effects, levels).read();
        var growth = new GrowthReader(export, catalogue);
        var costs = new CostReader(export, catalogue, growth);
        var actives = new ActiveReader(export);
        var abilities = new AbilityReader(export, catalogue, actives);
        List<Difficulty> difficulties = new DifficultyReader(export, texts).read();
        Equipment equipment = new EquipmentReader(export, catalogue, texts, sources, abilities).read(things);
        Fight fight = new FightReader(export, catalogue, texts).read(difficulties, equipment);
        Units units = new UnitReader(export, catalogue, texts, factions, sources, costs, abilities).read(things, fight);
        var index = new DistrictIndex(export, catalogue, texts, levels);
        List<EraStart> eras = new EraReader(export, catalogue, factions).read(things);
        Technologies technologies = new TechnologyReader(export, catalogue, texts, factions, sources, eras).read(things);
        HeroRules rules = new HeroRuleReader(export, catalogue, texts).read(technologies);
        Heroes heroes = new HeroReader(export, catalogue, texts, factions, sources, abilities, actives, yields, index).read(things, rules);
        var buildings = new BuildingReader(export, catalogue, texts, factions, sources, yields, costs, index);
        var adjacency = new AdjacencyReader(export, effects, yields, index, factions);
        var traits = new TraitReader(export, catalogue, effects);
        var districts = new DistrictReader(export, catalogue, texts, factions, effects, buildings, growth, index, adjacency,
                new DistrictTraits(export, factions, catalogue, effects, traits, index, things));
        Cities cities = new CityReader(catalogue, bad, buildings, districts, new ResourceReader(export, catalogue, costs)).read(things, units);
        var names = new NamesWithoutPage(export, texts);
        var stories = new StoryReader(export, flows, names);
        var factionReader = new FactionReader(export, catalogue, texts, factions, sources, effects, costs, traits, names, stories);
        WinningOver winningOver = factionReader.winningOver(heroes);
        Winning winning = new WinningReader(export, catalogue, factions, texts, effects)
                .read(things, cities, rules, winningOver, factionReader.changesOf(Way.BRIBE), difficulties);
        bad.reportWhatNoneHas("quest or event", Stream.concat(flows.all().map(QuestFlows.Quest::flow), events.values().stream()));
        var outcomes = new OutcomeReader(export, catalogue, names, effects, traits, factions, events, things, equipment, technologies);
        var earlier = new EarlierSteps(flows);
        var tasks = new TaskReader(export, catalogue, texts, spoken, outcomes, earlier);
        var talks = new TalkReader(catalogue, spoken);
        Quests quests = new QuestReader(export, catalogue, factions, flows, stories, talks, tasks, earlier, events)
                .read(things.majorFactions(), things, new EventReader(export, catalogue, spoken, talks, outcomes, events).read());
        List<MajorFaction> majorFactions = factionReader.major(things, units, heroes, technologies, cities);
        List<MinorFaction> minorFactions = factionReader.minor(things, units, heroes, cities);
        Causes causes = new ApprovalCauseReader(export, catalogue, yields, index, new LibraryReader(export, catalogue, costs))
                .read(things, technologies, cities, heroes, quests, majorFactions, minorFactions);
        return new GameData(version(export), things, units, technologies, cities, heroes, equipment, majorFactions, minorFactions,
                winningOver, new CustomFactionReader(export, catalogue, texts, factions, effects, traits, names)
                        .read(things, technologies, cities, majorFactions),
                new TreatyReader(export, catalogue, factions, effects).read(things), winning.with(quests), quests,
                new CodexReader(export, catalogue, texts, effects, actives, traits,
                        new CouncilReader(export, catalogue, factions, sources, names)).read(factionReader.peopleOfNoFaction(things)),
                new StatusWordsReader(export, catalogue, effects).read(),
                new ApprovalReader(export, catalogue, texts, factions).read(causes, winning.deeds(), majorFactions),
                factions.noUseFor(),
                new OldBuildingReader(export, texts, levels).read(), HeroReader.allKeys(export), bad.all()).withOwnersAndReach().inPlainWords();
    }

    private static GameVersion version(Export export) {
        return new GameVersion(manifest(export, "game.version").map(version -> version.split("\\+")[0]).orElse("not known"),
                // Then every start is a new version, or a browser would keep answers from an older file.
                manifest(export, "contentHash").orElseGet(() -> UUID.randomUUID().toString()));
    }

    private static Optional<String> manifest(Export export, String name) {
        Optional<String> value = export.sql("SELECT value FROM manifest WHERE name = :name").param("name", name).query(String.class).optional();
        export.bad().reportIfNone(name + " in its manifest", value.stream());
        return value;
    }
}
