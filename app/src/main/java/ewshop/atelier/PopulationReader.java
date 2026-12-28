package ewshop.atelier;

import ewshop.atelier.SourceReader.Giver;
import ewshop.core.Kind;
import ewshop.core.Ref;
import ewshop.core.Things;
import ewshop.core.faction.Population;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.Set;

/** Reads the people of the factions. */
final class PopulationReader {
    /** The export's word for a population that a faction begins with. */
    private static final String FROM_THE_START = "faction";
    private static final Set<String> MAKES_THEM = Set.of("action", "district");

    private record People(Catalogue.Entry entry, List<Giver> givers) {
        boolean isThereFromTheStart() {
            return givers.stream().anyMatch(giver -> giver.kind().equals(FROM_THE_START));
        }

        List<String> reach() {
            return givers.stream().flatMap(giver -> giver.factions().stream()).distinct().toList();
        }
    }

    private final StepReader steps;
    private final BadRecords bad;
    /** The people that a faction begins with come first. */
    private final List<People> all;

    PopulationReader(Export export, Catalogue catalogue, SourceReader sources, StepReader steps) {
        this.steps = steps;
        bad = export.bad();
        all = catalogue.listed(Kind.POPULATION).stream()
                .flatMap(entry -> bad.leaveOutIfBad(entry.path(), "population", () -> new People(entry, sources.givers(entry.path()))).stream())
                .sorted(Comparator.comparing((People people) -> !people.isThereFromTheStart())
                        .thenComparing(people -> people.entry.ref(), Ref.BY_NAME))
                .toList();
    }

    /** Those that no other faction can have. The record of a faction does not name all of them. */
    List<Population> onlyOf(Ref faction, Things things) {
        return all.stream().filter(people -> people.reach().equals(List.of(faction.key()))).flatMap(people -> read(people, things).stream()).toList();
    }

    /** Those that come with a minor faction. They are most of what it is, so without one of them it cannot be shown. */
    List<Population> comingWith(Ref minorFaction, Things things) {
        return all.stream().filter(people -> people.givers.stream().anyMatch(giver -> giver.isThing(minorFaction)))
                .map(people -> read(people, things).orElseThrow(() -> new IllegalStateException("cannot show its " + people.entry.ref().name())))
                .toList();
    }

    /** How the people of a minor faction come to the others. */
    List<Giver> waysFrom(Ref minorFaction) {
        return all.stream().flatMap(people -> people.givers.stream()).filter(giver -> giver.isThing(minorFaction)).toList();
    }

    private Optional<Population> read(People people, Things things) {
        return bad.leaveOutIfBad(people.entry.path(), "population", () -> population(people, things));
    }

    private Population population(People people, Things things) {
        List<Ref> madeBy = people.givers.stream().filter(giver -> MAKES_THEM.contains(giver.kind())).flatMap(giver -> giver.thing().stream())
                .distinct().toList();
        var thing = things.find(people.entry.ref().key()).orElseThrow();
        return new Population(thing.ref(), thing.text(), thing.effects(), steps.of(people.entry.path()), madeBy);
    }
}
