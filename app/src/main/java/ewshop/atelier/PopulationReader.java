package ewshop.atelier;

import ewshop.atelier.SourceReader.Giver;
import ewshop.core.Kind;
import ewshop.core.Ref;
import ewshop.core.Things;
import ewshop.core.faction.Population;
import java.util.Comparator;
import java.util.List;
import java.util.Set;
import java.util.function.Predicate;

/** Reads the people of the factions. */
final class PopulationReader {
    /** The export's word for a population that a faction begins with. */
    private static final String FROM_THE_START = "faction";
    private static final Set<String> MAKES_THEM = Set.of("action", "district");

    private final Catalogue catalogue;
    private final RichText texts;
    private final SourceReader sources;
    private final StepReader steps;
    private final BadRecords bad;

    PopulationReader(Export export, Catalogue catalogue, RichText texts, SourceReader sources, StepReader steps) {
        this.catalogue = catalogue;
        this.texts = texts;
        this.sources = sources;
        this.steps = steps;
        bad = export.bad();
    }

    /** Those that no other faction can have. The record of a faction does not name all of them. The people it begins with come first. */
    List<Population> onlyOf(Ref faction, Things things) {
        return populations(entry -> sources.reachedBy(entry.path()).equals(List.of(faction.key())), things);
    }

    /** Those that come with a minor faction. */
    List<Population> comingWith(Ref minorFaction, Things things) {
        return populations(entry -> givers(entry).stream().anyMatch(giver -> giver.isThing(minorFaction)), things);
    }

    private List<Population> populations(Predicate<Catalogue.Entry> wanted, Things things) {
        return catalogue.listed(Kind.POPULATION).stream().filter(wanted)
                .sorted(Comparator.comparing((Catalogue.Entry entry) -> !isThereFromTheStart(entry)).thenComparing(Catalogue.Entry::ref, Ref.BY_NAME))
                .flatMap(entry -> bad.leaveOutIfBad(entry.path(), "population", () -> population(entry, things)).stream()).toList();
    }

    private boolean isThereFromTheStart(Catalogue.Entry entry) {
        return givers(entry).stream().anyMatch(giver -> giver.kind().equals(FROM_THE_START));
    }

    private Population population(Catalogue.Entry entry, Things things) {
        List<Ref> madeBy = givers(entry).stream().filter(giver -> MAKES_THEM.contains(giver.kind()))
                .flatMap(giver -> giver.thing().stream()).distinct().toList();
        return new Population(entry.ref(), texts.read(entry.description()), things.find(entry.ref().key()).orElseThrow().effects(),
                steps.of(entry.path()), madeBy);
    }

    private List<Giver> givers(Catalogue.Entry entry) {
        return sources.givers(entry.path());
    }
}
