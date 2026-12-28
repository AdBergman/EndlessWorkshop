package ewshop.atelier;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toList;

import com.fasterxml.jackson.annotation.JsonProperty;
import ewshop.atelier.SourceReader.Giver;
import ewshop.core.Building;
import ewshop.core.Cities;
import ewshop.core.EffectLine;
import ewshop.core.Heroes;
import ewshop.core.Kind;
import ewshop.core.Ref;
import ewshop.core.Things;
import ewshop.core.Units;
import ewshop.core.faction.BuildingRow;
import ewshop.core.faction.HeroRow;
import ewshop.core.faction.MinorFaction;
import ewshop.core.faction.MinorFaction.Alliance;
import ewshop.core.faction.MinorFaction.CouncilEffect;
import ewshop.core.faction.MinorFaction.Elder;
import ewshop.core.faction.MinorFaction.Joining;
import ewshop.core.faction.MinorFaction.Price;
import ewshop.core.faction.MinorFaction.Way;
import ewshop.core.faction.Population;
import ewshop.core.faction.UnitRow;
import java.math.BigDecimal;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.jspecify.annotations.Nullable;

/** Puts together the factions that players meet in villages. */
final class MinorFactionReader {
    /** The file says it only with a tag. The game's glossary has the word for it. */
    private static final Map<String, String> TEMPERS = Map.of(
            "Tag_MinorFaction_Affinity_Peaceful", "GameMinorFactionPeaceful",
            "Tag_MinorFaction_Affinity_Hostile", "GameMinorFactionHostile");

    private static final String TAGS = """
            SELECT from_path AS faction, to_key AS tag FROM edges
            WHERE from_category = 'MinorFactionDefinition' AND json_pointer LIKE '/MinorEmpireDescriptors/%' AND proof = 'proven'
            """;

    private static final String ELDERS = """
            SELECT faction.to_path AS faction, faction.from_path AS elder, effect.to_path AS effect
            FROM edges faction
            JOIN edges effect ON effect.from_path = faction.from_path AND effect.proof = 'proven' AND effect.to_path IS NOT NULL
                AND (effect.json_pointer LIKE '/CouncilorEffect/%' OR effect.json_pointer LIKE '/PartnerEffect/%')
            WHERE faction.from_category = 'ElderCourtesanDefinition' AND faction.json_pointer LIKE '/Faction/%' AND faction.proof = 'proven'
            ORDER BY effect.id
            """;
    private static final int COUNCILOR_AND_PARTNER = 2;

    private record Tag(String faction, String tag) {}

    private record ElderEffect(String faction, String elder, String effect) {}

    /** @param words the rule for a price that grows; without it there is an amount */
    private record TermPrice(@JsonProperty("for") String way, String resource, boolean eachTurn, @Nullable String words,
                             @Nullable BigDecimal amount) {}

    /** @param words when it gives one of its traits, and when both */
    private record Terms(String words, List<String> traits, List<TermPrice> prices) {}

    private final Catalogue catalogue;
    private final RichText texts;
    private final CostReader costs;
    private final PopulationReader populations;
    private final StoryReader stories;
    private final BadRecords bad;
    private final Map<String, List<String>> tempers;
    private final Map<String, List<ElderEffect>> elders;
    private final Map<String, Terms> terms;
    private final Map<String, Map<String, String>> termLinks;

    MinorFactionReader(Export export, Catalogue catalogue, RichText texts, CostReader costs, PopulationReader populations, StoryReader stories) {
        this.catalogue = catalogue;
        this.texts = texts;
        this.costs = costs;
        this.populations = populations;
        this.stories = stories;
        bad = export.bad();
        tempers = export.sql(TAGS).query(Tag.class).stream().filter(tag -> TEMPERS.containsKey(tag.tag))
                .collect(groupingBy(Tag::faction, mapping(tag -> TEMPERS.get(tag.tag), toList())));
        elders = export.sql(ELDERS).query(ElderEffect.class).stream().collect(groupingBy(ElderEffect::faction));
        terms = export.field("minorFactionTerms", Terms.class);
        termLinks = export.links("minorFactionTerms");
    }

    List<MinorFaction> read(Things things, Units units, Heroes heroes, Cities cities) {
        List<MinorFaction> read = catalogue.listed(Kind.MINOR_FACTION).stream().sorted(Comparator.comparing(Catalogue.Entry::ref, Ref.BY_NAME))
                .flatMap(entry -> bad.leaveOutIfBad(entry.path(), "minor faction", () -> faction(entry, things, units, heroes, cities)).stream())
                .toList();
        bad.reportIfNone("population of a minor faction", read.stream().flatMap(one -> one.populations().stream()));
        bad.reportIfNone("building of a minor faction", read.stream().flatMap(one -> one.buildings().stream()));
        bad.reportIfNone("trait that keeps a minor faction out", read.stream().flatMap(one -> one.joining().closedBy().stream()));
        bad.reportIfNone("quest of a minor faction", read.stream().flatMap(one -> one.quests().stream()));
        return read;
    }

    private MinorFaction faction(Catalogue.Entry entry, Things things, Units units, Heroes heroes, Cities cities) {
        String path = entry.path();
        Ref faction = entry.ref();
        List<Population> people = populations.comingWith(faction, things);
        if (people.isEmpty()) {
            throw new IllegalStateException("has no people that come with it");
        }
        List<String> temper = tempers.getOrDefault(path, List.of());
        if (temper.size() != 1) {
            throw new IllegalStateException("is not either peaceful or hostile, but " + temper);
        }
        return MinorFaction.builder()
                .ref(faction)
                .temper(catalogue.withKey(temper.getFirst()))
                .introduction(texts.read(entry.lore()).orElseThrow(() -> new IllegalStateException("has no introduction")))
                .allianceRule(terms.get(path).words)
                .alliance(alliance(path, things))
                .elder(elder(path, things))
                .joining(joining(path, faction))
                .units(UnitRow.of(faction, units.units()))
                .heroes(HeroRow.of(faction, heroes.heroes()))
                .buildings(BuildingRow.of(broughtBy(people, cities), things))
                .populations(people)
                .quests(stories.questsOf(faction))
                .build();
    }

    /** Most have two traits with the same effect. They are one entry; the file does not say what the effect comes to when an empire has both. */
    private List<Alliance> alliance(String path, Things things) {
        List<Ref> traits = catalogue.pages(termLinks.get(path), "$.traits[%d]", terms.get(path).traits.size());
        if (traits.isEmpty()) {
            throw new IllegalStateException("does not say what it gives to an ally");
        }
        Map<List<EffectLine>, List<Ref>> byEffects = traits.stream()
                .collect(groupingBy(trait -> things.find(trait.key()).orElseThrow().effects(), LinkedHashMap::new, toList()));
        return byEffects.entrySet().stream().map(same -> new Alliance(onePerName(same.getValue()), same.getKey())).toList();
    }

    private static List<Ref> onePerName(List<Ref> traits) {
        var known = new HashSet<String>();
        return traits.stream().filter(trait -> known.add(trait.name())).toList();
    }

    private Elder elder(String path, Things things) {
        List<ElderEffect> found = elders.getOrDefault(path, List.of());
        if (found.size() != COUNCILOR_AND_PARTNER) {
            throw new IllegalStateException("has no Elder with one effect as a councilor and one as a partner, but " + found);
        }
        return new Elder(catalogue.page(found.getFirst().elder), found.stream().map(one -> catalogue.page(one.effect))
                .map(effect -> new CouncilEffect(effect, things.find(effect.key()).orElseThrow().effects())).toList());
    }

    private Joining joining(String path, Ref faction) {
        List<Giver> ways = populations.waysFrom(faction);
        return new Joining(terms.get(path).prices.stream().map(this::price).toList(),
                ways.stream().flatMap(way -> way.factions().stream()).distinct().map(catalogue::withKey).sorted(Ref.BY_NAME).toList(),
                ways.stream().flatMap(way -> way.closedBy().stream()).distinct().toList());
    }

    private Price price(TermPrice price) {
        String amount = Optional.ofNullable(price.words).or(() -> Optional.ofNullable(price.amount).map(BigDecimal::toPlainString))
                .orElseThrow(() -> new IllegalStateException("has a price without an amount"));
        return new Price(Json.word(Way.values(), price.way), amount, costs.currency(price.resource), price.eachTurn);
    }

    /** Its people bring it with one of their steps. */
    private static List<Building> broughtBy(List<Population> people, Cities cities) {
        List<Ref> opened = people.stream().flatMap(population -> population.collection().stream()).flatMap(step -> step.opens().stream()).toList();
        return cities.buildings().stream().filter(building -> opened.contains(building.ref())).toList();
    }
}
