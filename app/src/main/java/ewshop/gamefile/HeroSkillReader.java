package ewshop.gamefile;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.toList;
import static java.util.stream.Collectors.toSet;

import ewshop.domain.HeroSkill;
import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.domain.SkillTree;
import ewshop.domain.SkillTree.Level;
import ewshop.domain.SkillTree.Type;
import ewshop.domain.Thing;
import ewshop.domain.Things;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.TreeMap;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** Reads the skills that heroes learn, and the trees they stand in. */
final class HeroSkillReader {
    /** @param places where it stands. Many skills stand in the trees of several factions, each time with the same level */
    private record Learned(List<Place> places, List<String> requires, List<String> replacedBy) {}

    private record Place(String type, int level, int tierNumber) {}

    private record Spot(Ref skill, Ref tree, @Nullable String faction, @Nullable String heroClass, Place place) {}

    private final Catalogue catalogue;
    private final BadRecords bad;
    private final Map<String, String> classNames;
    private final Map<String, Learned> learned;
    private final Map<String, Map<String, String>> links;
    private final ActiveReader actives;

    HeroSkillReader(Export export, Catalogue catalogue, Map<String, String> classNames, ActiveReader actives) {
        this.catalogue = catalogue;
        this.actives = actives;
        this.classNames = classNames;
        bad = export.bad();
        learned = export.field("heroSkill", Learned.class);
        links = export.links("heroSkill");
        for (String part : List.of("faction", "class")) {
            Stream<String> places = links.values().stream().flatMap(link -> link.keySet().stream());
            bad.reportIfNone(part + " of a skill tree", places.filter(place -> place.endsWith(part)));
        }
    }

    /** @param trees those of the heroes. A skill in no other tree is not there: nobody can learn it */
    List<HeroSkill> skills(Set<Ref> trees, Things things) {
        return catalogue.listed(Kind.HERO_SKILL).stream()
                .flatMap(entry -> bad.leaveOutIfBad(entry.path(), "hero skill", () -> skill(entry, trees, things)).stream())
                .flatMap(Optional::stream).sorted(Comparator.comparing(HeroSkill::ref, Ref.BY_NAME)).toList();
    }

    private Optional<HeroSkill> skill(Catalogue.Entry entry, Set<Ref> trees, Things things) {
        List<Integer> levels = spots(entry).filter(spot -> trees.contains(spot.tree)).map(spot -> spot.place.level).distinct().toList();
        if (levels.isEmpty()) {
            return Optional.empty();
        }
        if (levels.size() > 1) {
            throw new IllegalStateException("has more than one level: " + levels);
        }
        Learned skill = learned.get(entry.path());
        Thing thing = things.find(entry.ref().key()).orElseThrow();
        return Optional.of(new HeroSkill(entry.ref(), levels.getFirst(), actives.of(entry.path()), thing.effects(), thing.neverHappens(),
                catalogue.pages(links.get(entry.path()), "$.requires[%d]", skill.requires.size()),
                catalogue.pages(links.get(entry.path()), "$.replacedBy[%d]", skill.replacedBy.size())));
    }

    /** @param skills those that could be read */
    List<SkillTree> trees(Set<Ref> trees, List<HeroSkill> skills) {
        Set<Ref> readable = skills.stream().map(HeroSkill::ref).collect(toSet());
        Map<Ref, List<Spot>> byTree = catalogue.listed(Kind.HERO_SKILL).stream().filter(entry -> readable.contains(entry.ref()))
                .flatMap(this::spots).filter(spot -> trees.contains(spot.tree)).collect(groupingBy(Spot::tree));
        return byTree.entrySet().stream()
                .flatMap(tree -> bad.leaveOutIfBad(tree.getKey().key(), "skill tree", () -> tree(tree.getKey(), tree.getValue())).stream())
                .sorted(Comparator.comparing(SkillTree::ref, Ref.BY_NAME)).toList();
    }

    private SkillTree tree(Ref tree, List<Spot> spots) {
        Map<Integer, List<Spot>> byLevel = spots.stream()
                .sorted(Comparator.comparing((Spot spot) -> spot.place.tierNumber).thenComparing(Spot::skill, Ref.BY_NAME))
                .collect(groupingBy(spot -> spot.place.level, TreeMap::new, toList()));
        Spot any = spots.getFirst(); // type, faction and class belong to the tree
        return new SkillTree(tree, Json.word(Type.values(), any.place.type), catalogue.at(any.faction),
                Optional.ofNullable(any.heroClass).map(classNames::get),
                byLevel.entrySet().stream().map(level -> new Level(level.getKey(), level.getValue().stream().map(Spot::skill).toList())).toList());
    }

    private Stream<Spot> spots(Catalogue.Entry entry) {
        List<Place> places = learned.get(entry.path()).places;
        return IntStream.range(0, places.size()).mapToObj(index -> {
            Map<String, String> link = links.get(entry.path());
            String place = "$.places[" + index + "].";
            return new Spot(entry.ref(), catalogue.page(link.get(place + "tree")), link.get(place + "faction"), link.get(place + "class"),
                    places.get(index));
        });
    }
}
