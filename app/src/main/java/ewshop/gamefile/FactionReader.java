package ewshop.gamefile;

import ewshop.domain.Cities;
import ewshop.domain.Heroes;
import ewshop.domain.Technologies;
import ewshop.domain.Things;
import ewshop.domain.Units;
import ewshop.domain.faction.MajorFaction;
import ewshop.domain.faction.MinorFaction;
import ewshop.domain.faction.MinorFaction.Way;
import ewshop.domain.faction.Population;
import ewshop.domain.faction.WinningOver;
import ewshop.domain.faction.WinningOver.Change;
import java.util.List;

/** Reads the factions of both kinds. What they have in common, one reader reads for both. */
final class FactionReader {
    private final MajorFactionReader major;
    private final MinorFactionReader minor;
    private final WinningOverReader winningOver;
    private final PopulationReader populations;

    FactionReader(Export export, Catalogue catalogue, RichText texts, Factions factions, SourceReader sources, EffectReader effects,
                  CostReader costs, TraitReader traits, NamesWithoutPage names, StoryReader stories) {
        var steps = new StepReader(export, catalogue, factions, effects);
        populations = new PopulationReader(export, catalogue, factions, sources, steps);
        var rises = new RiseReader(export, catalogue, texts);
        var actions = new FactionActionReader(export, catalogue, texts, effects, costs, rises);
        major = new MajorFactionReader(export, catalogue, texts, factions, effects, traits, names,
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

    List<Population> peopleOfNoFaction(Things things) {
        return populations.ofNoFaction(things);
    }

    WinningOver winningOver(Heroes heroes) {
        return winningOver.read(heroes);
    }

    /** What makes it cheaper or dearer, whichever minor faction it is about. */
    List<Change> changesOf(Way way) {
        return winningOver.changesOf(way);
    }
}
