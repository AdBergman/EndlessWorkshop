package ewshop.atelier;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.toMap;
import static java.util.stream.Collectors.toSet;

import ewshop.core.EffectLine;
import ewshop.core.EffectLine.Amount;
import ewshop.core.Hero;
import ewshop.core.Hero.Growth;
import ewshop.core.Hero.Numbers;
import ewshop.core.HeroRules;
import ewshop.core.HeroSkill;
import ewshop.core.Heroes;
import ewshop.core.Heroes.Attribute;
import ewshop.core.Heroes.CouncilorEffect;
import ewshop.core.Heroes.HeroClass;
import ewshop.core.Heroes.Trait;
import ewshop.core.Kind;
import ewshop.core.Ref;
import ewshop.core.Source;
import ewshop.core.Thing;
import ewshop.core.Things;
import ewshop.core.Yield;
import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.regex.MatchResult;
import java.util.regex.Pattern;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** Reads the heroes. This is the only place that knows how the export writes one. */
final class HeroReader {
    /** The names in {@link Numbers}, by those that the game has inside. */
    static final Map<String, String> NUMBERS = Map.of(
            "HealthPoints", "health", "DamageMin", "damageMin", "DamageMax", "damageMax", "DamageReductionFlat", "defense",
            "Focus", "criticalChance", "LandSpeed", "movement", "Strength", "might", "Dexterity", "determination",
            "Intellect", "intuition", "Constitution", "resilience");

    private static final String PARTS = """
            SELECT hero.path AS hero, substr(link.json_pointer, 2, instr(substr(link.json_pointer, 2), '/') - 1) AS part, link.to_path AS target
            FROM derived_fields hero JOIN edges link ON link.from_path = hero.path AND link.proof = 'proven' AND link.to_path IS NOT NULL
            WHERE hero.field = 'heroStart' AND part IN ('Class', 'CouncilorEffect', 'Traits')
            ORDER BY link.id
            """;

    private static final Pattern AMOUNT = Pattern.compile("\\d+(\\.\\d+)?");

    /** They have no page. */
    private static final String CLASSES = """
            SELECT path, title, description FROM names
            WHERE category = 'HeroClassDefinition' AND visibility = 'public' AND title IS NOT NULL
            ORDER BY title
            """;

    /**
     * The kind of a Councilor has the name of a seat. The game's inner word for it is not always the one that players see: its Development is
     * the Economic Councilor.
     */
    private static final String SEATS = """
            SELECT effect.key AS effect, seat.text AS seat FROM derived_fields effect
            JOIN texts seat ON seat.text_key = effect.value ->> '$.title' AND seat.ordinal = 0 AND seat.unfinished = 0
            WHERE effect.field = 'councilSeat'
            """;

    private record Part(String hero, String part, String target) {}

    private record Named(String path, String title, @Nullable String description) {}

    private record Seat(String effect, String seat) {}

    private record Start(List<Stat> attributes, List<Stat> stats, List<String> gear) {}

    /**
     * @param perAttribute what one point of an attribute adds to it, by the attribute. Null when none does
     * @param parts        what the value is made of
     */
    private record Stat(String property, BigDecimal value, BigDecimal withGear, BigDecimal perLevel, @Nullable Map<String, BigDecimal> perAttribute,
                        List<StatPart> parts) {}

    private record StatPart(String kind, String from) {}

    private record HirePrices(List<Row> table) {
        HirePrices {
            if (!table.stream().map(Row::hiredBefore).toList().equals(IntStream.range(0, table.size()).boxed().toList())) {
                throw new IllegalArgumentException("does not count the hired heroes from 0");
            }
        }
    }

    private record Row(int hiredBefore, List<Integer> byLevel) {}

    private final Catalogue catalogue;
    private final RichText texts;
    private final Factions factions;
    private final SourceReader sources;
    private final AbilityReader abilities;
    private final HeroSkillReader skills;
    private final YieldReader yields;
    private final DistrictIndex districts;
    private final BadRecords bad;
    private final List<Named> classes;
    private final Map<String, String> classNames;
    private final Map<String, String> seats;
    private final Map<String, List<Part>> parts;
    private final Map<String, Start> starts;
    private final Map<String, Map<String, String>> gear;
    private final Map<String, Object[]> trees;
    private final Map<String, Map<String, String>> treeLinks;
    private final Map<String, HirePrices> hirePrices;

    HeroReader(Export export, Catalogue catalogue, RichText texts, Factions factions, SourceReader sources, AbilityReader abilities,
               ActiveReader actives, YieldReader yields, DistrictIndex districts) {
        export.needs("councilSeat");
        this.catalogue = catalogue;
        this.texts = texts;
        this.factions = factions;
        this.sources = sources;
        this.abilities = abilities;
        this.yields = yields;
        this.districts = districts;
        bad = export.bad();
        classes = export.sql(CLASSES).query(Named.class).list();
        classNames = classes.stream().collect(toMap(Named::path, Named::title));
        skills = new HeroSkillReader(export, catalogue, classNames, actives);
        seats = export.sql(SEATS).query(Seat.class).stream().collect(toMap(Seat::effect, Seat::seat));
        parts = export.sql(PARTS).query(Part.class).stream().collect(groupingBy(Part::hero));
        bad.reportIfNone("trait of a hero", parts.values().stream().flatMap(List::stream).filter(part -> part.part.equals("Traits")));
        starts = export.field("heroStart", Start.class);
        bad.reportIfNone("number of a hero that an attribute raises",
                starts.values().stream().flatMap(start -> start.stats.stream()).filter(stat -> stat.perAttribute != null));
        gear = export.links("heroStart");
        trees = export.field("heroSkillTrees", Object[].class);
        treeLinks = export.links("heroSkillTrees");
        hirePrices = export.field("hirePrice", HirePrices.class);
    }

    /** The heroes of the old Codex: also those that the game's files mark as internal. */
    static List<String> allKeys(Export export) {
        return export.sql("SELECT key FROM names WHERE kind = 'hero' AND title IS NOT NULL").query(String.class).list();
    }

    Heroes read(Things things, HeroRules rules) {
        List<Hero> heroes = catalogue.listed(Kind.HERO).stream()
                .flatMap(entry -> bad.leaveOutIfBad(entry.path(), "hero", () -> hero(entry)).stream())
                .sorted(Comparator.comparing(Hero::ref, Ref.BY_NAME)).toList();
        List<Thing> traits = things.behind(heroes.stream().flatMap(hero -> hero.traits().stream()));
        Set<String> counted = starts.values().stream().flatMap(start -> Stream.concat(start.stats.stream(), start.attributes.stream()))
                .flatMap(stat -> stat.parts.stream()).filter(part -> part.kind.equals("trait")).map(StatPart::from).collect(toSet());
        Set<Ref> used = heroes.stream().flatMap(hero -> hero.trees().stream()).collect(toSet());
        List<HeroSkill> learned = skills.skills(used, things);
        return new Heroes(heroes,
                classes.stream().map(one -> new HeroClass(one.title, texts.read(one.description))).toList(),
                attributes(things),
                traits.stream().map(one -> new Trait(one.ref(), yieldsOf(one), one.effects(), counted.contains(one.ref().key()))).toList(),
                things.behind(heroes.stream().map(Hero::councilorEffect)).stream().flatMap(one -> councilorEffect(one).stream()).toList(),
                abilities.explain(heroes.stream().flatMap(hero -> hero.abilities().stream()), things),
                skills.trees(used, learned), learned,
                hirePrices.values().stream().findFirst().map(prices -> prices.table.stream().map(Row::byLevel).toList()).orElse(null), rules);
    }

    private Hero hero(Catalogue.Entry entry) {
        String path = entry.path();
        Start start = starts.get(path);
        Optional<Ref> faction = factions.ownerOf(path);
        List<Source> ways = sources.of(path).ways();
        return Hero.builder()
                .ref(entry.ref())
                .faction(faction)
                .heroClass(classNames.get(parts(path, "Class").getFirst()))
                .unitClass(abilities.classOf(path))
                .start(numbers(start, Stat::value))
                .withGear(numbers(start, Stat::withGear))
                .perLevel(growth(start))
                .range(abilities.range(path).orElseThrow())
                .gear(catalogue.pages(gear.get(path), "$.gear[%d]", start.gear.size()))
                .traits(parts(path, "Traits").stream().map(catalogue::page).toList())
                .councilorEffect(catalogue.page(parts(path, "CouncilorEffect").getFirst()))
                .abilities(abilities.of(path))
                .trees(catalogue.pages(treeLinks.get(path), "$[%d].tree", trees.get(path).length))
                .sources(ways)
                .drawnWithPopulation(Hero.isDrawnWithPopulation(faction, ways))
                .lore(texts.read(entry.lore()))
                .build();
    }

    private List<String> parts(String path, String wanted) {
        return parts.get(path).stream().filter(part -> part.part.equals(wanted)).map(Part::target).toList();
    }

    private static Numbers numbers(Start start, Function<Stat, BigDecimal> number) {
        Map<String, BigDecimal> all = byName(start, number);
        return Numbers.builder()
                .health(whole(all, "health"))
                .damageMin(whole(all, "damageMin"))
                .damageMax(whole(all, "damageMax"))
                .defense(whole(all, "defense"))
                .criticalChance(get(all, "criticalChance").doubleValue())
                .movement(whole(all, "movement"))
                .might(whole(all, "might"))
                .determination(whole(all, "determination"))
                .intuition(whole(all, "intuition"))
                .resilience(whole(all, "resilience"))
                .build();
    }

    private static Growth growth(Start start) {
        Map<String, BigDecimal> all = byName(start, Stat::perLevel);
        if (whole(all, "damageMin") != whole(all, "damageMax")) {
            throw new IllegalStateException("grows in another way than the site can say");
        }
        return new Growth(whole(all, "health"), whole(all, "damageMin"));
    }

    private static Map<String, BigDecimal> byName(Start start, Function<Stat, BigDecimal> number) {
        return Stream.concat(start.stats.stream(), start.attributes.stream()).filter(stat -> NUMBERS.containsKey(stat.property))
                .collect(toMap(stat -> NUMBERS.get(stat.property), number));
    }

    private static int whole(Map<String, BigDecimal> all, String name) {
        return get(all, name).intValueExact();
    }

    private static BigDecimal get(Map<String, BigDecimal> all, String name) {
        return Optional.ofNullable(all.get(name)).orElseThrow(() -> new IllegalStateException("has no " + name));
    }

    /** The game explains each of them on the page of an ability that every hero has. */
    private List<Attribute> attributes(Things things) {
        return Stream.of("Strength", "Dexterity", "Intellect", "Constitution").flatMap(property -> attribute(property, things).stream()).toList();
    }

    private Optional<Attribute> attribute(String property, Things things) {
        String key = "UnitAbility_Hero_" + property + "Trad";
        Optional<Thing> page = things.find(key);
        bad.reportIfNone("page " + key, page.stream());
        return page.flatMap(one -> bad.leaveOutIfBad(key, "attribute",
                () -> new Attribute(NUMBERS.get(property), one.ref(), one.text(), really(property, one))));
    }

    /** The text has one amount for Damage. The rules have one for the lowest and one for the highest. */
    private Optional<Amount> really(String property, Thing page) {
        Map<String, String> added = addedBy(property);
        Set<String> said = page.text().map(EffectLine::words).stream()
                .flatMap(words -> AMOUNT.matcher(words).results()).map(MatchResult::group).collect(toSet());
        if (added.isEmpty() || said.equals(Set.copyOf(added.values()))) {
            return Optional.empty();
        }
        String per = " per " + page.ref().name();
        if (added.keySet().equals(Set.of("HealthPoints"))) {
            return Optional.of(new Amount(Optional.of("Health"), added.get("HealthPoints") + per));
        }
        if (added.keySet().equals(Set.of("DamageMin", "DamageMax"))) {
            return Optional.of(new Amount(Optional.of("Damage"),
                    added.get("DamageMin") + " to the lowest and " + added.get("DamageMax") + " to the highest" + per));
        }
        throw new IllegalStateException("adds to " + added.keySet() + ", and the site has no words for that");
    }

    /** What one point adds to the numbers of every hero, by the number. */
    private Map<String, String> addedBy(String property) {
        return starts.values().stream().flatMap(start -> start.stats.stream())
                .filter(stat -> stat.perAttribute != null && stat.perAttribute.containsKey(property))
                .collect(toMap(Stat::property, stat -> stat.perAttribute.get(property).toPlainString(), (one, other) -> {
                    if (!one.equals(other)) {
                        throw new IllegalStateException("does not add the same to every hero");
                    }
                    return one;
                }));
    }

    private Optional<CouncilorEffect> councilorEffect(Thing effect) {
        String key = effect.ref().key();
        return bad.leaveOutIfBad(key, "seat in the Council", () -> new CouncilorEffect(effect.ref(), seats.get(key), yieldsOf(effect),
                effect.effects().stream().flatMap(line -> yields.savedBy(line).stream()).distinct().toList(), effect.effects()));
    }

    private List<Yield> yieldsOf(Thing thing) {
        return thing.effects().stream().flatMap(line -> yields.in(line, districts.namedIn(line)).stream()).toList();
    }
}
