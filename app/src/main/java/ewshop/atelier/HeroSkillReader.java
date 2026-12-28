package ewshop.atelier;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.toList;
import static java.util.stream.Collectors.toSet;

import ewshop.core.HeroSkill;
import ewshop.core.HeroSkill.Active;
import ewshop.core.Kind;
import ewshop.core.Ref;
import ewshop.core.SkillTree;
import ewshop.core.SkillTree.Level;
import ewshop.core.SkillTree.Type;
import ewshop.core.Things;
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
    /** A skill gives the hero an ability. If that is one to use in a battle, the ability names it. */
    private static final String USED_IN_BATTLE = """
            SELECT gives.path AS skill, used.to_path AS battle_skill
            FROM derived_fields kind
            JOIN derived_links gives ON gives.path = kind.path AND gives.field = 'gives'
            JOIN edges used ON used.from_path = gives.to_path AND used.proof = 'proven' AND used.to_path IS NOT NULL
                AND used.json_pointer LIKE '%BattleSkillReference%'
            WHERE kind.field = 'recordKind' AND kind.value ->> '$.kind' = 'heroSkill'
            """;

    private record Used(String skill, String battleSkill) {}

    private record SkillUse(@Nullable String words) {}

    private record BattleSkillRange(int range, boolean useUnitRange) {}

    /** @param places where it stands. Many skills stand in the trees of several factions, each time with the same level */
    private record Learned(List<Place> places, List<String> requires, List<String> replacedBy) {}

    private record Place(String type, int level, int tierNumber) {}

    private record Spot(Ref skill, Ref tree, @Nullable String faction, @Nullable String heroClass, Place place) {}

    private final Catalogue catalogue;
    private final BadRecords bad;
    private final Map<String, String> classNames;
    private final Map<String, Learned> learned;
    private final Map<String, Map<String, String>> links;
    private final Map<String, List<Used>> used;
    private final Map<String, SkillUse> uses;
    private final Map<String, BattleSkillRange> ranges;

    HeroSkillReader(Export export, Catalogue catalogue, Map<String, String> classNames) {
        this.catalogue = catalogue;
        this.classNames = classNames;
        bad = export.bad();
        learned = export.field("heroSkill", Learned.class);
        links = export.links("heroSkill");
        for (String part : List.of("faction", "class")) {
            Stream<String> places = links.values().stream().flatMap(link -> link.keySet().stream());
            bad.reportIfNone(part + " of a skill tree", places.filter(place -> place.endsWith(part)));
        }
        used = export.sql(USED_IN_BATTLE).query(Used.class).stream().collect(groupingBy(Used::skill));
        bad.reportIfNone("hero skill that is used in a battle", used.values().stream());
        uses = export.field("skillUse", SkillUse.class);
        ranges = export.field("battleSkillRange", BattleSkillRange.class);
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
        return Optional.of(new HeroSkill(entry.ref(), levels.getFirst(), active(entry.path()),
                things.find(entry.ref().key()).orElseThrow().effects(),
                catalogue.pages(links.get(entry.path()), "$.requires[%d]", skill.requires.size()),
                catalogue.pages(links.get(entry.path()), "$.replacedBy[%d]", skill.replacedBy.size())));
    }

    private Optional<Active> active(String path) {
        List<Used> all = used.getOrDefault(path, List.of());
        if (all.size() > 1) {
            throw new IllegalStateException("is used in a battle in more than one way");
        }
        return all.stream().map(Used::battleSkill).findFirst().map(skill -> {
            BattleSkillRange reach = ranges.get(skill);
            return new Active(uses.get(skill).words, reach.useUnitRange ? Optional.empty() : Optional.of(reach.range));
        });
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
