package ewshop.seo;

import ewshop.application.codex.Entry;
import ewshop.application.heading.KindNames;
import ewshop.domain.Gift;
import ewshop.domain.InWords;
import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.domain.Source;
import ewshop.domain.Source.Opens;
import ewshop.domain.Technology;
import ewshop.domain.Unlock;
import ewshop.seo.Facts.Fact;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.toList;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.TreeMap;
import java.util.stream.Stream;

/** What the page Technologies says about one, with its words: {@code frontend/src/technologies/}. */
class TechnologyFacts {
    private final List<Technology> technologies;
    private final Names names;
    private final Ways ways;
    private final ForWhom forWhom;
    private final GameWords words;

    TechnologyFacts(List<Technology> technologies, Names names, Ways ways, ForWhom forWhom, GameWords words) {
        this.technologies = technologies;
        this.names = names;
        this.ways = ways;
        this.forWhom = forWhom;
        this.words = words;
    }

    /** What an unlock lets a player do, in the order of the page. */
    private enum Lets {
        BUILD("Build"), RECRUIT("Recruit"), EVOLVE("Evolve into"), ORDER("Order"), CONVERT("Converter");

        private final String words;

        Lets(String words) {
            this.words = words;
        }

        private static Lets of(Unlock unlock) {
            return switch (unlock.opens()) {
                case ACTION -> ORDER;
                case BUILD -> unlock.thing().filter(thing -> thing.kind() == Kind.UNIT).isPresent() ? RECRUIT : BUILD;
                case CONVERSION -> CONVERT;
                case EVOLUTION -> EVOLVE;
            };
        }
    }

    Facts of(Technology technology, Entry entry) {
        var numbers = new ArrayList<Fact>();
        technology.era().ifPresent(era -> numbers.add(new Fact("Era", String.valueOf(era))));
        numbers.add(new Fact("Field", technology.field()));
        technology.lowestPrice().ifPresent(price -> numbers.add(new Fact("Price", "from " + Prices.number(price) + " Science")));

        List<String> below = Stream.of(entry.faction().isPresent() ? Optional.<String>empty() : forWhom.words(technology.onlyFor()).map(EntryWords::sentence),
                Optional.of(technology).filter(one -> one.lowestPrice().isEmpty()).map(TechnologyFacts::withoutAPrice)).flatMap(Optional::stream).toList();
        List<Ref> neededBy = technologies.stream().filter(other -> other.requires().contains(technology.ref())).map(Technology::ref).toList();
        return Facts.builder().numbers(numbers).below(below.isEmpty() ? Html.NOTHING : Html.styled("p", "muted", Html.text(String.join(" ", below))))
                .parts(List.of(opens(technology.unlocks()),
                        Parts.part("Immediate effect", 0, Parts.pairs(technology.gives().stream().map(this::gift).toList())),
                        Parts.part("Related technologies", 0, Parts.pairs(Parts.pair("Prerequisite", names.inOneLine(technology.requires())),
                                Parts.pair("Exclusive with", names.inOneLine(technology.excludes())), Parts.pair("Required by", names.inOneLine(neededBy)))),
                        ways.part(technology.era().isPresent() ? "Other sources" : "Source", technology.sources(), technology.onlyFor())))
                .kind(technology.era().map(era -> "Technology, Era " + era)).description(description(technology, entry)).build();
    }

    /** A quest gives it finished, or lets a player research it. */
    private static String withoutAPrice(Technology technology) {
        if (technology.era().isPresent()) {
            return "Price: Not known.";
        }
        return technology.sources().stream().filter(source -> source.opens().equals(Optional.of(Opens.RESEARCH))).findFirst()
                .flatMap(source -> source.from().map(Ref::name).or(source::name)).map(quest -> "It can be researched after the quest " + quest + ".")
                .orElse(technology.sources().isEmpty() ? "Price: Not known." : "It comes finished, without research.");
    }

    private Html opens(List<Unlock> unlocks) {
        var byKind = unlocks.stream().collect(groupingBy(Lets::of, TreeMap::new, toList()));
        return Parts.part("Unlocks", unlocks.size(), Parts.pairs(byKind.entrySet().stream()
                .map(kind -> Parts.pair(kind.getKey().words, ofOneKind(kind.getValue()))).toList()));
    }

    /** What has words of its own takes a line of its own. */
    private Html ofOneKind(List<Unlock> unlocks) {
        List<Ref> named = unlocks.stream().filter(unlock -> unlock.text().isEmpty()).flatMap(unlock -> unlock.thing().stream()).toList();
        List<Html> explained = unlocks.stream().filter(unlock -> unlock.text().isPresent() || unlock.thing().isEmpty()).map(this::withItsWords).toList();
        return Html.all(names.inOneLine(named), Html.all(explained));
    }

    private Html withItsWords(Unlock unlock) {
        Html name = unlock.thing().map(thing -> Html.link(names.addresses().of(thing), thing.name())).orElseGet(() -> Html.text(unlock.name().orElse("")));
        return Html.tag("p", name, unlock.text().map(text -> Html.all(Html.text(": "), words.text(text))).orElse(Html.NOTHING));
    }

    private Html gift(Gift gift) {
        return gift.thing().map(thing -> Parts.pair(KindNames.of(thing.kind()).one(), names.inOneLine(List.of(thing))))
                .or(() -> gift.heroes().map(heroes -> Parts.pair("Heroes", Html.text("the choice of 1 of " + heroes.amount() + ", level " + heroes.fromLevel()
                        + " to " + heroes.toLevel()))))
                .orElseGet(() -> Parts.pair("Dust", Html.text(gift.amountOfDust().orElseThrow())));
    }

    /** "Necrophage Technology of Era 4, Economy, from 2,693 Science. Unlocks Scavengers Lair.", then what it gives and does. */
    private static List<String> description(Technology technology, Entry entry) {
        String head = entry.faction().map(owner -> owner.name() + " ").orElse("") + "Technology"
                + technology.era().map(era -> " of Era " + era).orElse("") + ", "
                + technology.field() + technology.lowestPrice().map(price -> ", from " + Prices.number(price) + " Science").orElse("") + ".";
        List<String> opens = technology.unlocks().stream().flatMap(unlock -> unlock.thing().map(Ref::name).or(unlock::name).stream()).distinct().toList();
        List<String> gives = technology.gives().stream().flatMap(gift -> gift.thing().map(Ref::name)
                .or(() -> gift.heroes().map(heroes -> "1 of " + heroes.amount() + " Heroes")).stream()).toList();
        Stream<String> about = Stream.of(head, opens.isEmpty() ? "" : "Unlocks " + InWords.aFew(opens) + ".",
                gives.isEmpty() ? "" : "Gives " + InWords.aFew(gives) + ".");
        return Stream.concat(about, GameWords.apart(technology.effects()).stream()).filter(sentence -> !sentence.isEmpty()).toList();
    }
}
