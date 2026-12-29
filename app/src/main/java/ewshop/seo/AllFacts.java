package ewshop.seo;

import ewshop.application.codex.Entry;
import ewshop.application.codex.Owner;
import ewshop.domain.Building;
import ewshop.domain.GameData;
import ewshop.domain.Kind;
import ewshop.domain.Ref;
import java.util.HashMap;
import java.util.Map;
import java.util.function.Function;
import org.springframework.stereotype.Component;

/** Finds what the record of a thing says beside its entry in the Codex. It is written when it is asked for. */
@Component
class AllFacts {
    private final Map<String, Function<Entry, Facts>> byKey = new HashMap<>();
    private final HeroFacts heroes;
    private final PopulationFacts populations;

    AllFacts(GameData game, Addresses addresses) {
        var names = new Names(addresses);
        var words = new GameWords(addresses, game.codex().drafts());
        var forWhom = new ForWhom(game.things().majorFactions());
        var ways = new Ways(names, forWhom);

        var units = new UnitFacts(game.units(), game.codex().vision(), names, ways, words);
        game.units().units().forEach(unit -> add(unit.ref(), _ -> units.of(unit)));

        heroes = new HeroFacts(game.heroes(), names, ways, words);
        game.heroes().heroes().forEach(hero -> add(hero.ref(), _ -> heroes.of(hero)));

        var items = new ItemFacts(game.equipment(), game.heroes().attributes(), names, ways, words);
        game.equipment().items().forEach(item -> add(item.ref(), _ -> items.of(item)));

        var technologies = new TechnologyFacts(game.technologies().technologies(), names, ways, forWhom, words);
        game.technologies().technologies().forEach(technology -> add(technology.ref(), entry -> technologies.of(technology, entry)));

        var buildings = new BuildingFacts(game.cities().buildings(), names, ways, forWhom, words);
        game.cities().districts().forEach(district -> add(district.building().ref(), entry -> buildings.of(district, entry)));
        for (Building improvement : game.cities().improvements()) {
            add(improvement.ref(), entry -> buildings.of(improvement, entry));
        }

        var resources = new ResourceFacts(names, words);
        game.cities().resources().forEach(resource -> {
            add(resource.ref(), _ -> resources.of(resource));
            resource.extractor().ifPresent(extractor -> add(extractor.ref(), _ -> resources.of(extractor, resource.ref())));
        });

        populations = new PopulationFacts(names, words);
        var winning = new WinningFacts(game.winning(), names, words);
        game.winning().paths().forEach(path -> {
            add(path.ref(), _ -> winning.of(path));
            path.conditions().forEach(goal -> add(goal.ref(), _ -> winning.of(goal)));
        });
    }

    private void add(Ref thing, Function<Entry, Facts> facts) {
        byKey.put(thing.key(), facts);
    }

    Facts of(Entry entry) {
        if (EntryPage.isASkillOfHeroes(entry)) {
            return heroes.ofSkills(entry.whoHas().orElseThrow().stream().filter(who -> who.kind() == Kind.HERO_SKILL).map(Owner::ref).toList());
        }
        if (entry.people().isPresent()) {
            return populations.of(entry.people().orElseThrow());
        }
        return byKey.getOrDefault(entry.ref().key(), _ -> Facts.NONE).apply(entry);
    }
}
