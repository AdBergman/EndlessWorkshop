package ewshop.atelier;

import ewshop.core.Cities;
import ewshop.core.Heroes;
import ewshop.core.Technologies;
import ewshop.core.Things;
import ewshop.core.Units;
import ewshop.core.faction.MajorFaction;
import ewshop.core.faction.MinorFaction;
import java.util.List;

/** Reads the factions of both kinds. What they have in common, one reader reads for both. */
final class FactionReader {
    private final MajorFactionReader major;
    private final MinorFactionReader minor;

    FactionReader(Export export, Catalogue catalogue, RichText texts, Factions factions, SourceReader sources, EffectReader effects, CostReader costs,
                  DistrictIndex districts) {
        var names = new NamesWithoutPage(export, texts);
        var steps = new StepReader(catalogue, effects);
        var populations = new PopulationReader(export, catalogue, texts, sources, steps);
        var stories = new StoryReader(export, catalogue, names);
        var actions = new FactionActionReader(export, catalogue, effects, costs);
        major = new MajorFactionReader(export, catalogue, texts, factions, effects, districts, names,
                new FactionSystemReader(export, catalogue, texts, names, steps), actions,
                new StanceReader(export, catalogue, names, effects, actions, stories), populations, stories);
        minor = new MinorFactionReader(export, catalogue, texts, sources, costs, populations, stories);
    }

    List<MajorFaction> major(Things things, Units units, Heroes heroes, Technologies technologies, Cities cities) {
        return major.read(things, units, heroes, technologies, cities);
    }

    List<MinorFaction> minor(Things things, Units units, Heroes heroes, Cities cities) {
        return minor.read(things, units, heroes, cities);
    }
}
