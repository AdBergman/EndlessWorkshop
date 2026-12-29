package ewshop.encyclopedia;

import ewshop.core.InWords;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toList;

import ewshop.core.Combat;
import ewshop.core.Ref;
import ewshop.core.Unit;
import ewshop.core.Units;
import ewshop.encyclopedia.Facts.Fact;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Stream;

/** What the page Units says about a unit, with its words: {@code frontend/src/units/}. */
class UnitFacts {
    private final Map<Ref, Integer> vision;
    private final Names names;
    private final Ways ways;
    private final AbilityRows abilities;
    /** What a unit can become, by its key. */
    private final Map<String, List<Ref>> next;

    /** @param vision how far a unit sees */
    UnitFacts(Units units, Map<Ref, Integer> vision, Names names, Ways ways, GameWords words) {
        this.vision = vision;
        this.names = names;
        this.ways = ways;
        this.abilities = AbilityRows.of(names.addresses(), words, units.abilities());
        this.next = units.units().stream().filter(unit -> unit.evolvesFrom().isPresent())
                .collect(groupingBy(unit -> unit.evolvesFrom().get().key(), mapping(Unit::ref, toList())));
    }

    Facts of(Unit unit) {
        List<Ref> after = next.getOrDefault(unit.ref().key(), List.of());
        Html evolution = Parts.pairs(Parts.pair("Evolves from", names.inOneLine(unit.evolvesFrom().stream().toList())),
                Parts.pair("Evolves into", names.inOneLine(after)));
        return Facts.builder().numbers(numbers(unit)).below(unit.combat() != null ? Html.NOTHING
                        : Html.styled("p", "muted", Html.text("Health, Damage, Defense, Critical and Movement: Not known.")))
                .sayAll(true)
                .parts(List.of(Parts.part("Evolution", 0, evolution), abilities.part("Abilities", unit.abilities(), "Unit"),
                        ways.part("Source", unit.sources(), unit.faction().stream().toList())))
                .description(description(unit, after)).build();
    }

    private List<Fact> numbers(Unit unit) {
        var numbers = new ArrayList<Fact>();
        Combat combat = unit.combat();
        if (combat != null) {
            numbers.addAll(List.of(new Fact("Health", String.valueOf(combat.health())),
                    new Fact("Damage", FightNumbers.damage(combat.damageMin(), combat.damageMax())),
                    new Fact("Defense", EntryWords.withMinus(String.valueOf(combat.defense()))),
                    new Fact("Critical", FightNumbers.critical(combat.criticalChance()))));
        }
        numbers.add(new Fact("Range", String.valueOf(unit.range())));
        if (combat != null) {
            numbers.add(new Fact("Movement", String.valueOf(combat.movement())));
        }
        Optional.ofNullable(vision.get(unit.ref())).ifPresent(tiles -> numbers.add(new Fact("Vision Range", String.valueOf(tiles))));
        numbers.addAll(List.of(new Fact("Upkeep", unit.upkeep() == null ? "Not known" : unit.upkeep() + " Dust"),
                new Fact("Era", unit.fromTheStart() ? "From the start" : unit.era().map(String::valueOf).orElse("No fixed Era")),
                new Fact("Class", unit.unitClass().name())));
        Prices.first(unit.costs()).ifPresent(price -> numbers.add(new Fact(unit.evolvesFrom().isEmpty() ? "To recruit" : "To evolve", price)));
        return numbers;
    }

    /** "Ranged Unit of the Kin of Sheredyn, Era 2: 140 Health, 45 to 55 Damage, Range 3.", then its abilities and its evolution. */
    private List<String> description(Unit unit, List<Ref> after) {
        String owner = unit.faction().map(faction -> " of the " + faction.name()).orElse("");
        String era = unit.fromTheStart() ? ", from the start" : unit.era().map(number -> ", Era " + number).orElse("");
        Combat combat = unit.combat();
        String fight = combat == null ? "" : combat.health() + " Health, " + FightNumbers.damage(combat.damageMin(), combat.damageMax()).replace("–", " to ")
                + " Damage, ";
        List<String> own = abilities.namesOfItsOwn(unit.abilities());
        return Stream.of(Optional.of(unit.unitClass().name() + " Unit" + owner + era + ": " + fight + "Range " + unit.range() + "."),
                Optional.of(String.join(", ", own) + ".").filter(_ -> !own.isEmpty()),
                Optional.of("Evolves into " + InWords.inOneSentence(after.stream().map(Ref::name).toList(), "and") + ".").filter(_ -> !after.isEmpty()),
                unit.evolvesFrom().filter(_ -> after.isEmpty()).map(before -> "Evolves from " + before.name() + "."))
                .flatMap(Optional::stream).toList();
    }
}
