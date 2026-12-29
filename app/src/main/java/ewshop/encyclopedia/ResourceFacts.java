package ewshop.encyclopedia;

import ewshop.core.KindNames;
import ewshop.core.InWords;
import static java.util.stream.Collectors.counting;
import static java.util.stream.Collectors.groupingBy;

import ewshop.core.Ref;
import ewshop.core.Resource;
import ewshop.core.Resource.Extractor;
import ewshop.core.Resource.Group;
import ewshop.encyclopedia.Facts.Fact;
import ewshop.encyclopedia.Names.Named;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;

/** What the page Cities says about a resource and what extracts it, with its words: {@code frontend/src/cities/ResourceInspector.tsx}. */
record ResourceFacts(Names names, GameWords words) {

    Facts of(Resource resource) {
        Optional<String> price = resource.extractor().map(Extractor::costs).flatMap(Prices::first);
        List<Html> makers = Stream.concat(
                resource.extractor().stream().map(extractor -> maker(extractor.ref(), price.orElse(""), words.whatItDoes(extractor.ref(), extractor.effects(), List.of()))),
                resource.givenBy().stream().map(giver -> maker(giver.ref(), giver.faction().map(Ref::name).orElse(KindNames.of(giver.ref().kind()).one()),
                        words.whatItDoes(giver.ref(), giver.effects(), List.of())))).toList();
        return Facts.builder().numbers(Stream.concat(Stream.of(new Fact("Group", group(resource.group()))),
                        price.stream().map(first -> new Fact("Extractor", first))).toList())
                .onlyATale(true).heading(Optional.of("As a Resource Booster:").filter(_ -> !resource.booster().isEmpty()))
                .parts(List.of(Parts.part("Produced by", makers.size(), Parts.rows(makers)),
                        Parts.part("Use", resource.usedBy().size(),
                                resource.usedBy().isEmpty() ? Html.NOTHING : names.byKind(Named.all(resource.usedBy())))))
                .description(description(resource, price)).build();
    }

    private Html maker(Ref ref, String how, Html does) {
        return Parts.row(Html.link(names.addresses().of(ref), ref.name()), how, does);
    }

    private static String group(Group group) {
        return group == Group.LUXURY ? "Luxury" : "Strategic";
    }

    private static List<String> description(Resource resource, Optional<String> price) {
        var uses = resource.usedBy().stream().collect(groupingBy(Ref::kind, LinkedHashMap::new, counting()));
        List<String> paid = uses.entrySet().stream().map(kind -> kind.getValue() + " "
                + (kind.getValue() == 1 ? KindNames.of(kind.getKey()).one() : KindNames.of(kind.getKey()).all())).toList();
        return Stream.of(Optional.of(group(resource.group()) + " resource."),
                Optional.of("As a Resource Booster: " + GameWords.sentences(resource.booster())).filter(_ -> !resource.booster().isEmpty()),
                Optional.of("Pays for " + InWords.inOneSentence(paid, "and") + ".").filter(_ -> !paid.isEmpty()),
                price.map(first -> "Its extractor costs " + first + ".")).flatMap(Optional::stream).toList();
    }

    Facts of(Extractor extractor, Ref resource) {
        Optional<String> price = Prices.first(extractor.costs());
        return Facts.builder().numbers(price.stream().map(first -> new Fact("Price", first)).toList())
                .parts(List.of(Parts.part("Resource", 0, Html.tag("p", names.inOneLine(List.of(resource))))))
                .description(Stream.of(Optional.of(GameWords.sentences(extractor.effects())).filter(does -> !does.isEmpty()),
                        price.map(first -> "Costs " + first + ".")).flatMap(Optional::stream).toList()).build();
    }
}
