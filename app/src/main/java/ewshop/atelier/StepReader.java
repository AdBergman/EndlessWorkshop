package ewshop.atelier;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.toList;

import ewshop.atelier.EffectReader.Given;
import ewshop.core.EffectLine;
import ewshop.core.Ref;
import ewshop.core.faction.Step;
import java.util.List;
import java.util.TreeMap;

/** Reads the steps of a gauge and of a population. */
final class StepReader {
    private final Catalogue catalogue;
    private final EffectReader effects;

    StepReader(Catalogue catalogue, EffectReader effects) {
        this.catalogue = catalogue;
        this.effects = effects;
    }

    List<Step> of(String path) {
        List<Given> gifts = effects.given(path);
        if (gifts.stream().anyMatch(gift -> gift.step() == null)) {
            throw new IllegalStateException("has a step without a number");
        }
        return gifts.stream().collect(groupingBy(Given::step, TreeMap::new, toList())).values().stream().map(this::step).toList();
    }

    private Step step(List<Given> gifts) {
        List<Ref> opens = gifts.stream().filter(this::isAThing).map(gift -> catalogue.page(gift.target())).distinct().toList();
        List<EffectLine> lines = gifts.stream().filter(gift -> !isAThing(gift)).flatMap(gift -> effects.linesOf(gift).stream()).toList();
        return new Step(gifts.getFirst().step(), gifts.getFirst().threshold(), opens, EffectLine.withoutRepeats(lines));
    }

    /** It has a page that says what it does. The rest are nameless effects, whose lines stand here. */
    private boolean isAThing(Given gift) {
        return gift.text() == null && catalogue.at(gift.target()).isPresent();
    }
}
