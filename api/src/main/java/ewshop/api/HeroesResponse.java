package ewshop.api;

import ewshop.application.codex.Codex;
import ewshop.domain.Ability;
import ewshop.domain.HeroRules;
import ewshop.domain.HeroSkill;
import ewshop.domain.Heroes;
import ewshop.domain.SkillTree;
import ewshop.domain.UnitClass;
import java.util.List;
import lombok.Builder;
import lombok.NonNull;
import org.jspecify.annotations.Nullable;

/** Everything that the lists of heroes and of their skills show, and one opened hero, skill or tree. The fields are those of {@link Heroes}. */
@Builder
record HeroesResponse(@NonNull List<HeroResponse> heroes, @NonNull List<Heroes.HeroClass> classes, @NonNull List<UnitClass> unitClasses,
                      @NonNull List<Heroes.Attribute> attributes, @NonNull List<Heroes.Trait> traits,
                      @NonNull List<Heroes.CouncilorEffect> councilorEffects, @NonNull List<Ability> abilities, @NonNull List<SkillTree> trees,
                      @NonNull List<HeroSkill> skills, @Nullable List<List<Integer>> hirePrices, @NonNull HeroRules rules) {

    static HeroesResponse of(Heroes heroes, Codex codex) {
        return builder()
                .heroes(heroes.heroes().stream().map(hero -> HeroResponse.of(hero, codex)).toList())
                .classes(heroes.classes())
                .unitClasses(heroes.unitClasses())
                .attributes(heroes.attributes())
                .traits(heroes.traits())
                .councilorEffects(heroes.councilorEffects())
                .abilities(heroes.abilities())
                .trees(heroes.trees())
                .skills(heroes.skills())
                .hirePrices(heroes.hirePrices())
                .rules(heroes.rules())
                .build();
    }
}
