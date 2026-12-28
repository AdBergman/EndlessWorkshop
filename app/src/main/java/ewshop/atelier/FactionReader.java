package ewshop.atelier;

import ewshop.core.Cities;
import ewshop.core.Heroes;
import ewshop.core.Technologies;
import ewshop.core.Things;
import ewshop.core.Units;
import ewshop.core.faction.MajorFaction;
import ewshop.core.faction.MinorFaction;
import ewshop.core.faction.WinningOver;
import java.util.List;

/** Reads the factions of both kinds. What they have in common, one reader reads for both. */
final class FactionReader {
    private final MajorFactionReader major;
    private final MinorFactionReader minor;
    private final WinningOverReader winningOver;

    FactionReader(Export export, Catalogue catalogue, RichText texts, Factions factions, SourceReader sources, QuestAnswers answers,
                  EffectReader effects, CostReader costs) {
        var names = new NamesWithoutPage(export, texts);
        var steps = new StepReader(export, catalogue, factions, effects);
        var populations = new PopulationReader(export, catalogue, factions, sources, steps);
        var stories = new StoryReader(export, catalogue, names, answers);
        var rises = new RiseReader(export, catalogue, texts);
        var actions = new FactionActionReader(export, catalogue, texts, effects, costs, rises);
        major = new MajorFactionReader(export, catalogue, texts, factions, effects, names,
                new FactionSystemReader(export, catalogue, texts, sources, names, steps), actions,
                new StanceReader(export, catalogue, names, effects, actions, stories), populations, stories);
        winningOver = new WinningOverReader(export, catalogue, texts, factions, sources, stories, rises);
        minor = new MinorFactionReader(export, catalogue, texts, factions, costs, rises, winningOver, populations, stories);
    }

    List<MajorFaction> major(Things things, Units units, Heroes heroes, Technologies technologies, Cities cities) {
        return major.read(things, units, heroes, technologies, cities);
    }

    List<MinorFaction> minor(Things things, Units units, Heroes heroes, Cities cities) {
        return minor.read(things, units, heroes, cities);
    }

    WinningOver winningOver(Heroes heroes) {
        return winningOver.read(heroes);
    }
}
