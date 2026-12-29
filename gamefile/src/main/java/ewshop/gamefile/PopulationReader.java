package ewshop.gamefile;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.toMap;

import ewshop.domain.EffectLine;
import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.domain.Things;
import ewshop.domain.Yield;
import ewshop.domain.faction.Population;
import ewshop.domain.faction.Population.Food;
import ewshop.domain.faction.Step;
import ewshop.gamefile.SourceReader.Giver;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import org.jspecify.annotations.Nullable;

/** Reads the people of the factions. */
final class PopulationReader {
    /** The export's word for a population that a faction begins with. */
    private static final String FROM_THE_START = "faction";
    private static final Set<String> MAKES_THEM = Set.of("action", "district");

    /** The same record says what they eat, and what they cost instead where nobody eats. */
    private static final String EATS = """
            SELECT has.from_path AS population, change.value ->> '$.TargetProperty' AS property,
                   change.value ->> '$.ConstantStack[0].RawValue' / 1000 AS amount
            FROM derived_fields kind
            JOIN edges has ON has.from_path = kind.path AND has.json_pointer LIKE '/Descriptors/%' AND has.proof = 'proven'
            JOIN records effect ON effect.path = has.to_path, json_each(effect.json, '$.Effects') part,
                json_each(part.value, '$.PropertyEffects') change
            WHERE kind.field = 'recordKind' AND kind.value ->> '$.kind' = 'population'
                AND change.value ->> '$.ToTargetOperation' = 0 AND json_array_length(change.value, '$.RpnOperationStack') = 0
                AND change.value ->> '$.ConstantStack[0].RawValue' % 1000 = 0
            """;
    /** A line that is only for one kind of work has its icon, which is named like its record. */
    private static final String KINDS_OF_WORK = "SELECT key FROM records WHERE category = 'PopulationCategoryDefinition'";
    private static final String FOOD = "PopulationFoodConsumption";
    private static final String DUST = "PopulationMoneyConsumption";

    private record Eats(String population, String property, int amount) {}

    private record People(Catalogue.Entry entry, List<Giver> givers) {
        boolean isThereFromTheStart() {
            return givers.stream().anyMatch(giver -> giver.kind().equals(FROM_THE_START));
        }

        List<String> reach() {
            return givers.stream().flatMap(giver -> giver.factions().stream()).distinct().toList();
        }
    }

    private final Catalogue catalogue;
    private final Factions factions;
    private final StepReader steps;
    private final BadRecords bad;
    private final Map<String, Map<String, Integer>> eats;
    private final Set<String> kindsOfWork;
    /** The people that a faction begins with come first. */
    private final List<People> all;

    PopulationReader(Export export, Catalogue catalogue, Factions factions, SourceReader sources, StepReader steps) {
        this.catalogue = catalogue;
        this.factions = factions;
        this.steps = steps;
        bad = export.bad();
        eats = export.sql(EATS).query(Eats.class).stream()
                .collect(groupingBy(Eats::population, toMap(Eats::property, Eats::amount, (first, _) -> first)));
        bad.reportIfNone("Food that a population eats", eats.values().stream().filter(one -> one.containsKey(FOOD)));
        bad.reportIfNone("Dust that a population costs", eats.values().stream().filter(one -> one.containsKey(DUST)));
        kindsOfWork = Set.copyOf(export.sql(KINDS_OF_WORK).query(String.class).list());
        bad.reportIfNone("kind of work for a population", kindsOfWork.stream());
        all = catalogue.listed(Kind.POPULATION).stream()
                .flatMap(entry -> bad.leaveOutIfBad(entry.path(), "population", () -> new People(entry, sources.givers(entry.path()))).stream())
                .sorted(Comparator.comparing((People people) -> !people.isThereFromTheStart())
                        .thenComparing(people -> people.entry.ref(), Ref.BY_NAME))
                .toList();
    }

    /** Those that no other faction can have. The record of a faction does not name all of them. */
    List<Population> onlyOf(Ref faction, Things things) {
        boolean food = !factions.noUseFor(faction.key()).contains(Yield.Kind.FOOD);
        return all.stream().filter(people -> people.reach().equals(List.of(faction.key())))
                .flatMap(people -> read(people, things, food, path -> steps.of(path, faction)).stream()).toList();
    }

    /** Those that come with a minor faction. They are most of what it is, so without one of them it cannot be shown. */
    List<Population> comingWith(Ref minorFaction, Things things) {
        return all.stream().filter(people -> people.givers.stream().anyMatch(giver -> giver.isThing(minorFaction)))
                .peek(this::reportIfDustIsAnotherNumber)
                .map(people -> read(people, things, true, steps::forAll)
                        .orElseThrow(() -> new IllegalStateException("cannot show its " + people.entry.ref().name())))
                .toList();
    }

    /** Such as one that only a hero of an event brings. */
    List<Population> ofNoFaction(Things things) {
        return all.stream().filter(people -> people.reach().size() != 1
                        && people.givers.stream().flatMap(giver -> giver.thing().stream()).noneMatch(giver -> giver.kind() == Kind.MINOR_FACTION))
                .flatMap(people -> read(people, things, true, steps::forAll).stream()).toList();
    }

    /** The page says once for all of them that who has no Food pays the same number of Dust. */
    private void reportIfDustIsAnotherNumber(People people) {
        Map<String, Integer> numbers = eats.getOrDefault(people.entry.path(), Map.of());
        if (!Objects.equals(numbers.get(FOOD), numbers.get(DUST))) {
            bad.report(people.entry.path() + " costs another number of Dust than of Food, and the site says that it is the same.");
        }
    }

    /** How the people of a minor faction come to the others. */
    List<Giver> waysFrom(Ref minorFaction) {
        return all.stream().flatMap(people -> people.givers.stream()).filter(giver -> giver.isThing(minorFaction)).toList();
    }

    /** @param food what its people cost; if not, it is Dust */
    private @Nullable Food eats(People people, boolean food) {
        Integer amount = eats.getOrDefault(people.entry.path(), Map.of()).get(food ? FOOD : DUST);
        return amount == null ? null : new Food(amount, catalogue.withKey(food ? "GameFood" : "GameDust"));
    }

    private Optional<Population> read(People people, Things things, boolean food, Function<String, List<Step>> collection) {
        return bad.leaveOutIfBad(people.entry.path(), "population", () -> population(people, things, eats(people, food), collection));
    }

    private Population population(People people, Things things, @Nullable Food eats, Function<String, List<Step>> collection) {
        List<Ref> madeBy = people.givers.stream().filter(giver -> MAKES_THEM.contains(giver.kind())).flatMap(giver -> giver.thing().stream())
                .distinct().toList();
        var thing = things.find(people.entry.ref().key()).orElseThrow();
        Optional<Ref> trait = catalogue.listed(Kind.TRAIT).stream().map(Catalogue.Entry::ref)
                .filter(ref -> ref.name().equals(thing.ref().name())).findFirst();
        return new Population(thing.ref(), thing.text(), trait, eats, thing.effects(), workOf(thing.effects()), collection.apply(people.entry.path()),
                madeBy);
    }

    private List<String> workOf(List<EffectLine> effects) {
        return effects.stream().flatMap(line -> line.text().stream()).filter(piece -> piece.icon().filter(kindsOfWork::contains).isPresent())
                .flatMap(piece -> piece.text().stream()).map(String::strip).distinct().toList();
    }
}
