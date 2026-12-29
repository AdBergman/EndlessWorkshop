package ewshop.seo;

import ewshop.application.codex.Entry;
import ewshop.application.heading.KindNames;
import ewshop.domain.Building;
import ewshop.domain.Building.FactionEra;
import ewshop.domain.Building.Limit;
import ewshop.domain.District;
import ewshop.domain.District.Level;
import ewshop.domain.District.Neighbours;
import ewshop.domain.District.Rule;
import ewshop.domain.EffectLine;
import ewshop.domain.Ref;
import ewshop.seo.Facts.Fact;
import static java.util.Comparator.comparing;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.joining;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toList;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.TreeMap;
import java.util.stream.Stream;

/** What the page Cities says about a District or an improvement, with its words: {@code frontend/src/cities/}. */
class BuildingFacts {
    private final List<Building> buildings;
    private final Names names;
    private final Ways ways;
    private final ForWhom forWhom;
    private final GameWords words;

    BuildingFacts(List<Building> buildings, Names names, Ways ways, ForWhom forWhom, GameWords words) {
        this.buildings = buildings;
        this.names = names;
        this.ways = ways;
        this.forWhom = forWhom;
        this.words = words;
    }

    private record InEra(int era, List<Ref> factions) {}

    Facts of(District district, Entry entry) {
        List<Html> rules = district.placement().stream().filter(Rule::byGame).flatMap(rule -> Optional.ofNullable(rule.text()).stream())
                .map(text -> Html.tag("p", words.text(text))).toList();
        // Where nobody is sure of any level, the sentence at the end says enough.
        boolean marksDoubt = !district.levels().stream().flatMap(level -> level.needs().stream()).allMatch(Neighbours::notConfirmed);
        Html levels = Html.all(Parts.pairs(district.levels().stream()
                        .map(level -> Parts.pair("Level " + level.number(), level(level, district.building(), marksDoubt))).toList()),
                district.doubt().map(doubt -> Html.tag("p", Html.text(doubt))).orElse(Html.NOTHING));
        return of(district.building(), entry, List.of(Parts.part("Levels", 0, levels), Parts.part("Placement", 0, Html.all(rules))),
                district.builtBy());
    }

    Facts of(Building improvement, Entry entry) {
        return of(improvement, entry, List.of(), Optional.empty());
    }

    private Facts of(Building building, Entry entry, List<Html> ofADistrict, Optional<String> builtBy) {
        List<InEra> eras = eras(building);
        Optional<Integer> era = eras.stream().findFirst().map(InEra::era).or(building::era);
        Optional<String> price = Prices.first(building.costs());
        var numbers = new ArrayList<Fact>();
        era.ifPresent(number -> numbers.add(new Fact("Era", String.valueOf(number))));
        price.ifPresent(first -> numbers.add(new Fact("Price", first)));
        building.limit().ifPresent(limit -> numbers.add(new Fact("Limit", limit(limit))));

        Optional<String> whom = entry.faction().isPresent() ? Optional.empty() : forWhom.words(building.onlyFor());
        List<String> below = Stream.concat(whom.map(EntryWords::sentence).stream(),
                eras.stream().skip(1).map(other -> "Era " + other.era + " for " + ForWhom.names(other.factions) + ".")).toList();
        var parts = new ArrayList<>(ofADistrict);
        parts.add(Parts.part("Units", 0, Html.all(building.givesUnits().stream()
                .map(army -> Html.tag("p", Html.text(army.amount() + " × "), names.inOneLine(List.of(army.unit())))).toList())));
        parts.add(Parts.part("Other versions", 0, Parts.pairs(insteadOf(building))));
        parts.add(building.sources().isEmpty() ? Parts.part("Unlocked by", 0, builtBy.map(who -> Html.tag("p", Html.text(who))).orElse(Html.NOTHING))
                : ways.part("Unlocked by", building.sources(), building.onlyFor()));
        return Facts.builder().numbers(numbers).below(below.isEmpty() ? Html.NOTHING : Html.styled("p", "muted", Html.text(String.join(" ", below))))
                .parts(parts).description(description(entry, building, era, price, whom)).build();
    }

    /** In which Era its factions have it first. The Era of the most stands first. Empty where it is the same for all. */
    private static List<InEra> eras(Building building) {
        Map<Integer, List<Ref>> byEra = building.eraByFaction().stream()
                .collect(groupingBy(FactionEra::era, TreeMap::new, mapping(FactionEra::faction, toList())));
        return byEra.entrySet().stream().map(era -> new InEra(era.getKey(), era.getValue()))
                .sorted(comparing(era -> -era.factions.size())).toList();
    }

    /** A faction can have another one in the place of this. */
    private List<Html> insteadOf(Building building) {
        Html common = Parts.pair("In place of", names.inOneLine(building.standsFor().stream().toList()));
        Stream<Html> versions = buildings.stream().filter(other -> other.standsFor().equals(Optional.of(building.ref())))
                .map(other -> Parts.pair(String.join(", ", other.onlyFor().stream().map(Ref::name).toList()), names.inOneLine(List.of(other.ref()))));
        return Stream.concat(Stream.of(common), versions).toList();
    }

    /** "4 Districts beside it, not for the Necrophage", and what the level adds. */
    private Html level(Level level, Building building, boolean marksDoubt) {
        List<Html> needs = level.needs().stream().map(need -> need(need, building, marksDoubt)).toList();
        Html name = level.name() == null || level.name().equals(building.ref().name()) ? Html.NOTHING : Html.tag("p", Html.text(level.name()));
        List<EffectLine> adds = level.adds();
        return Html.all(name, Html.all(needs), adds.isEmpty() ? Html.NOTHING : words.effects(adds, List.of()));
    }

    private Html need(Neighbours need, Building building, boolean marksDoubt) {
        Html what = need.of().map(district -> Html.all(Html.text(need.amount() + " "), Html.link(names.addresses().of(district), district.name())))
                .orElseGet(() -> Html.text(need.amount() + (need.amount() == 1 ? " District" : " Districts")));
        String whom = forWhom.among(building.onlyFor()).words(need.onlyFor()).map(some -> ", " + some).orElse("");
        String doubt = need.notConfirmed() && marksDoubt ? ": not certain" : "";
        return Html.tag("p", Html.text("with "), what, Html.text(" beside it" + whom + doubt));
    }

    private static String limit(Limit limit) {
        return switch (limit) {
            case ONE_PER_CITY -> "One per City";
            case ONE_PER_EMPIRE -> "One per Empire";
            case ONE_PER_SETTLEMENT -> "One per City or Camp";
            case ONE_PER_TERRITORY -> "One per Territory";
            case ONE_PER_WORLD -> "One in the world";
        };
    }

    /** What it does, then its Era, whom it is for and its price. */
    private static List<String> description(Entry entry, Building building, Optional<Integer> era, Optional<String> price, Optional<String> whom) {
        String does = SearchResult.whatItDoes(entry);
        String brings = building.givesUnits().stream().map(army -> "Comes with " + army.amount() + " × " + army.unit().name() + ".").collect(joining(" "));
        String kind = KindNames.of(entry.ref().kind()).one();
        String eraAndOwner = Stream.of(era.map(number -> "Era " + number), entry.faction().map(owner -> "only for the " + owner.name()).or(() -> whom))
                .flatMap(Optional::stream).collect(joining(", "));
        return Stream.of(does.isEmpty() ? kind + "." : does, brings, EntryWords.sentence(eraAndOwner), price.map(first -> "Price: " + first + ".").orElse(""))
                .filter(sentence -> !sentence.isEmpty()).toList();
    }
}
