package ewshop.domain.faction;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.domain.Hero;
import ewshop.domain.Hero.Numbers;
import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.domain.Source;
import ewshop.domain.Source.Way;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class HeroRowTest {
    private static final Ref REED = new Ref(Kind.MAJOR_FACTION, "Reed", "Reed Folk");
    private static final Ref OWL = new Ref(Kind.MAJOR_FACTION, "Owl", "Owl Court");
    private static final Ref MARSH = new Ref(Kind.MINOR_FACTION, "Marsh", "Marsh Choir");

    @Test
    void aHeroOfAnotherFactionStandsLastWhenNoOneElseCanGetIt() {
        List<Hero> heroes = List.of(
                hero("only for the Reed Folk", MARSH, comesTo(REED)),
                hero("for two", MARSH, comesTo(REED, OWL)),
                hero("also for everybody", MARSH, comesTo(REED), comesTo()),
                hero("also for the Owls", MARSH, comesTo(REED), comesTo(OWL)),
                hero("no way known", MARSH),
                hero("their own", REED, comesTo()));

        assertThat(namesOf(REED, heroes)).containsExactly("their own", "only for the Reed Folk");
        assertThat(namesOf(OWL, heroes)).isEmpty();
        assertThat(namesOf(MARSH, heroes)).hasSize(5).doesNotContain("their own");
    }

    private static List<String> namesOf(Ref faction, List<Hero> heroes) {
        return HeroRow.of(faction, heroes).stream().map(hero -> hero.ref().name()).toList();
    }

    private static Hero hero(String name, Ref faction, Source... sources) {
        return Hero.builder().ref(new Ref(Kind.HERO, name, name)).faction(Optional.of(faction)).start(Numbers.builder().build())
                .sources(List.of(sources)).build();
    }

    private static Source comesTo(Ref... factions) {
        return new Source(Way.QUEST, Optional.empty(), Optional.empty(), Optional.empty(), Optional.empty(), Optional.empty(),
                Optional.empty(), false, false, Optional.empty(), List.of(factions));
    }
}
