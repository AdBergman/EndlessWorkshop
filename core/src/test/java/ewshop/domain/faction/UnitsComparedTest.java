package ewshop.domain.faction;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.Combat;
import ewshop.domain.Cost;
import ewshop.domain.Cost.Purpose;
import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.domain.Unit;
import ewshop.domain.faction.UnitsCompared.Both;
import ewshop.domain.faction.UnitsCompared.Comes;
import ewshop.domain.faction.UnitsCompared.Damage;
import ewshop.domain.faction.UnitsCompared.Difference;
import ewshop.domain.faction.UnitsCompared.Origin;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class UnitsComparedTest {
    private static final Ref REED = new Ref(Kind.MAJOR_FACTION, "Reed", "Reed Folk");
    private static final Ref OWL = new Ref(Kind.MAJOR_FACTION, "Owl", "Owl Court");
    private static final Ref TORCH = new Ref(Kind.UNIT_CLASS, "Torch", "Torch");
    private static final Ref LABOUR = new Ref(Kind.TERM, "GameIndustry", "Labour");
    private static final Combat STRONG = new Combat(44, 5, 9, 2, 0.05, 4);

    @Test
    void theSameUnitIsKnownByItsNameAndHasAKeyOfItsOwn() {
        assertThat(compare(unit(OWL, "Heron").build(), unit(REED, "Heron").build())).isEqualTo(new UnitsCompared(List.of(), List.of(), List.of()));
    }

    @Test
    void whatOnlyOneOfThemHasStandsApart() {
        UnitsCompared compared = compare(unit(OWL, "Judge").build(), unit(REED, "Heron").build());

        assertThat(compared.different()).isEmpty();
        assertThat(compared.onlyHere()).extracting(Ref::name).containsExactly("Judge");
        assertThat(compared.onlyThere()).extracting(Ref::name).containsExactly("Heron");
    }

    @Test
    void onlyTheValuesThatDifferAreSaid() {
        Difference heron = difference(unit(OWL, "Heron").combat(new Combat(50, 5, 12, 2, 0.05, 4)).upkeep(null).build(), unit(REED, "Heron").build());

        assertThat(heron.health()).contains(new Both<>(50, 44));
        assertThat(heron.damage()).contains(new Both<>(new Damage(5, 12), new Damage(5, 9)));
        assertThat(heron.upkeep()).contains(new Both<>(null, 3));
        assertThat(List.of(heron.defense(), heron.criticalChance(), heron.movement(), heron.range(), heron.step(), heron.unitClass(), heron.comes(),
                heron.origin(), heron.costs(), heron.abilities())).allMatch(Optional::isEmpty);
    }

    @Test
    void aUnitWithoutCombatValuesHasNoneToCompare() {
        assertThat(difference(unit(OWL, "Heron").combat(null).build(), unit(REED, "Heron").build()).health()).contains(new Both<>(null, 44));
    }

    /** The first form has the same name in both, so it is the same origin. */
    @Test
    void anOriginIsTheSameByItsName() {
        Unit here = unit(OWL, "Heron").tier(1).evolvesFrom(Optional.of(ref(OWL, "Chick"))).build();

        assertThat(compare(here, unit(REED, "Heron").tier(1).evolvesFrom(Optional.of(ref(REED, "Chick"))).build()).different()).isEmpty();
        Difference heron = difference(here, unit(REED, "Heron").build());
        assertThat(heron.origin()).contains(new Both<>(new Origin(Optional.of(ref(OWL, "Chick"))), new Origin(Optional.empty())));
        assertThat(heron.step()).contains(new Both<>(1, 0));
    }

    /** The prices of Era 3 and later are the same, and the Owl Court cannot have it before. */
    @Test
    void aUnitThatComesLaterHasNoOtherPriceForThat() {
        Difference heron = difference(unit(OWL, "Heron").era(Optional.of(3)).costs(List.of(price(150, 3), price(240, 4))).build(),
                unit(REED, "Heron").era(Optional.of(2)).costs(List.of(price(90, 1), price(150, 3), price(240, 4))).build());

        assertThat(heron.comes()).contains(new Both<>(new Comes(false, Optional.of(3)), new Comes(false, Optional.of(2))));
        assertThat(heron.costs()).isEmpty();
    }

    @Test
    void aPriceThatIsAnotherOneLaterIsTheLaterOne() {
        Difference heron = difference(unit(OWL, "Heron").costs(List.of(price(90, 1), price(170, 3))).build(),
                unit(REED, "Heron").costs(List.of(price(90, 1), price(150, 3))).build());

        assertThat(heron.costs()).contains(new Both<>(List.of(price(170, 3)), List.of(price(150, 3))));
    }

    @Test
    void onlyTheAbilitiesThatTheOtherOneLacksAreSaid() {
        Difference heron = difference(unit(OWL, "Heron").abilities(List.of(ability("Glow"), ability("Glare"))).build(),
                unit(REED, "Heron").abilities(List.of(ability("Hum"), ability("Glow"))).build());

        assertThat(heron.abilities()).contains(new Both<>(List.of(ability("Glare")), List.of(ability("Hum"))));
    }

    private static UnitsCompared compare(Unit... units) {
        return UnitsCompared.of(OWL, REED, List.of(units));
    }

    private static Difference difference(Unit here, Unit there) {
        List<Difference> different = compare(here, there).different();
        assertThat(different).hasSize(1);
        return different.getFirst();
    }

    private static Unit.UnitBuilder unit(Ref faction, String name) {
        return Unit.builder().ref(ref(faction, name)).faction(Optional.of(faction)).unitClass(TORCH).evolvesFrom(Optional.empty()).combat(STRONG)
                .range(1).upkeep(3).era(Optional.of(1)).costs(List.of(price(90, 1))).abilities(List.of()).sources(List.of()).lore(Optional.empty());
    }

    private static Ref ref(Ref faction, String name) {
        return new Ref(Kind.UNIT, faction.key() + name, name);
    }

    private static Ref ability(String name) {
        return new Ref(Kind.ABILITY, name, name);
    }

    private static Cost price(int amount, int fromEra) {
        return new Cost(Purpose.RECRUIT, Optional.of(amount), Optional.empty(), LABOUR, Optional.of(fromEra), Optional.empty(), false);
    }
}
