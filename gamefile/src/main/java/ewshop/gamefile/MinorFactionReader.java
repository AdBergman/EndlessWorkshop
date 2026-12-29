package ewshop.gamefile;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.partitioningBy;
import static java.util.stream.Collectors.toList;

import com.fasterxml.jackson.annotation.JsonProperty;
import ewshop.domain.Cities;
import ewshop.domain.EffectLine;
import ewshop.domain.Heroes;
import ewshop.domain.Kind;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import ewshop.domain.Things;
import ewshop.domain.Units;
import ewshop.domain.faction.BuildingRow;
import ewshop.domain.faction.HeroRow;
import ewshop.domain.faction.MinorFaction;
import ewshop.domain.faction.MinorFaction.Alliance;
import ewshop.domain.faction.MinorFaction.CouncilEffect;
import ewshop.domain.faction.MinorFaction.Elder;
import ewshop.domain.faction.MinorFaction.Joining;
import ewshop.domain.faction.MinorFaction.Price;
import ewshop.domain.faction.MinorFaction.Temper;
import ewshop.domain.faction.MinorFaction.Way;
import ewshop.domain.faction.Population;
import ewshop.domain.faction.UnitRow;
import ewshop.gamefile.SourceReader.Giver;
import java.math.BigDecimal;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** Puts together the factions that players meet in villages. */
final class MinorFactionReader {
    private static final String HOSTILE = "Hostile";
    /** The file says it only with a tag. The game's glossary has a word with the same end. The peaceful factions come first. */
    private static final List<String> TEMPERS = List.of("Peaceful", HOSTILE);
    private static final String TEMPER_TAG = "Tag_MinorFaction_Affinity_";
    private static final String TEMPER_WORD = "GameMinorFaction";

    private static final String TAGS = """
            SELECT from_path AS faction, to_key AS tag FROM edges
            WHERE from_category = 'MinorFactionDefinition' AND json_pointer LIKE '/MinorEmpireDescriptors/%' AND proof = 'proven'
            """;

    private static final String ELDERS = """
            SELECT faction.to_path AS faction, faction.from_path AS elder, effect.to_path AS effect,
                effect.json_pointer LIKE '/PartnerEffect/%' AS asPartner
            FROM edges faction
            JOIN edges effect ON effect.from_path = faction.from_path AND effect.proof = 'proven' AND effect.to_path IS NOT NULL
                AND (effect.json_pointer LIKE '/CouncilorEffect/%' OR effect.json_pointer LIKE '/PartnerEffect/%')
            WHERE faction.from_category = 'ElderCourtesanDefinition' AND faction.json_pointer LIKE '/Faction/%' AND faction.proof = 'proven'
            """;

    /** The traits that bring an Elder. */
    private static final String BRINGS = "SELECT path AS trait, to_path AS elder FROM derived_links WHERE field = 'gives'"
            + " AND to_path IN (SELECT from_path FROM edges WHERE from_category = 'ElderCourtesanDefinition')";

    private record Tag(String faction, String tag) {}

    private record Brings(String trait, String elder) {}

    private record ElderEffect(String faction, String elder, String effect, boolean asPartner) {}

    /** @param words the rule for a price that grows; without it there is an amount */
    private record TermPrice(@JsonProperty("for") String way, String resource, boolean eachTurn, @Nullable String words,
                             @Nullable BigDecimal amount) {}

    private record Terms(List<String> traits, List<TermPrice> prices) {}

    private final Catalogue catalogue;
    private final RichText texts;
    private final Factions factions;
    private final CostReader costs;
    private final RiseReader rises;
    private final WinningOverReader winningOver;
    private final PopulationReader populations;
    private final StoryReader stories;
    private final BadRecords bad;
    private final Map<String, List<String>> tempers;
    private final Map<String, List<ElderEffect>> elders;
    private final List<Brings> brings;
    private final Map<String, Terms> terms;
    private final Map<String, Map<String, String>> termLinks;

    MinorFactionReader(Export export, Catalogue catalogue, RichText texts, Factions factions, CostReader costs, RiseReader rises,
                       WinningOverReader winningOver, PopulationReader populations, StoryReader stories) {
        this.catalogue = catalogue;
        this.texts = texts;
        this.factions = factions;
        this.costs = costs;
        this.rises = rises;
        this.winningOver = winningOver;
        this.populations = populations;
        this.stories = stories;
        bad = export.bad();
        tempers = export.sql(TAGS).query(Tag.class).stream().filter(tag -> TEMPERS.stream().anyMatch(temper -> tag.tag.equals(TEMPER_TAG + temper)))
                .collect(groupingBy(Tag::faction, mapping(tag -> TEMPER_WORD + tag.tag.substring(TEMPER_TAG.length()), toList())));
        elders = export.sql(ELDERS).query(ElderEffect.class).stream().collect(groupingBy(ElderEffect::faction));
        brings = export.sql(BRINGS).query(Brings.class).list();
        terms = export.field("minorFactionTerms", Terms.class);
        termLinks = export.links("minorFactionTerms");
    }

    List<MinorFaction> read(Things things, Units units, Heroes heroes, Cities cities) {
        List<MinorFaction> read = catalogue.listed(Kind.MINOR_FACTION).stream().sorted(Comparator.comparing(Catalogue.Entry::ref, Ref.BY_NAME))
                .flatMap(entry -> bad.leaveOutIfBad(entry.path(), "minor faction", () -> faction(entry, things, units, heroes, cities)).stream())
                .sorted(Comparator.comparing(faction -> TEMPERS.indexOf(faction.temper().ref().key().substring(TEMPER_WORD.length()))))
                .toList();
        bad.reportIfNone("population of a minor faction", read.stream().flatMap(one -> one.populations().stream()));
        bad.reportIfNone("building of a minor faction", read.stream().flatMap(one -> one.buildings().stream()));
        bad.reportIfNone("trait that keeps a minor faction out", read.stream().flatMap(one -> one.joining().closedBy().stream()));
        bad.reportIfNone("price of a minor faction in numbers",
                read.stream().flatMap(one -> one.joining().prices().stream()).filter(price -> price.rises().isPresent()));
        bad.reportIfNone("trait of a Protectorate that brings the Elder", read.stream().filter(one -> one.elder().comesWithIt()));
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
        return MinorFaction.builder()
                .ref(faction)
                .temper(temper(path))
                .introduction(texts.read(entry.lore()).orElseThrow(() -> new IllegalStateException("has no introduction")))
                .alliance(alliance(path, things))
                .elder(elder(path, things))
                .joining(joining(path, faction))
                .units(UnitRow.of(faction, units.units()))
                .heroes(HeroRow.of(faction, heroes.heroes()))
                .buildings(broughtBy(people, cities, things))
                .populations(people)
                .quests(stories.questsOf(faction))
                .build();
    }

    /** The first of several lines only says what kind of word it is. */
    private Temper temper(String path) {
        List<String> words = tempers.getOrDefault(path, List.of());
        if (words.size() != 1) {
            throw new IllegalStateException("is not either peaceful or hostile, but " + words);
        }
        Catalogue.Entry word = catalogue.listed(Kind.TERM).stream().filter(term -> term.ref().key().equals(words.getFirst()))
                .findFirst().orElseThrow(() -> new IllegalStateException("has a temper that the game has no word for"));
        List<List<Piece>> lines = Stream.ofNullable(word.description()).flatMap(String::lines).flatMap(line -> texts.read(line).stream()).toList();
        if (lines.isEmpty()) {
            throw new IllegalStateException("has a temper that the game does not explain");
        }
        return new Temper(word.ref(), lines.size() > 1 ? lines.subList(1, lines.size()) : lines, words.getFirst().equals(TEMPER_WORD + HOSTILE));
    }

    /** The two traits of a minor faction do the same, and only one of them can be had today: that is one entry. */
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
        Map<Boolean, List<CouncilEffect>> asPartner = found.stream().collect(partitioningBy(ElderEffect::asPartner, mapping(one -> {
            Ref effect = catalogue.page(one.effect);
            return new CouncilEffect(effect, things.find(effect.key()).orElseThrow().effects());
        }, toList())));
        if (asPartner.get(false).size() != 1 || asPartner.get(true).size() != 1) {
            throw new IllegalStateException("has no Elder with one effect as a councilor and one as a partner, but " + found);
        }
        String elder = found.getFirst().elder;
        boolean comesWithIt = IntStream.range(0, terms.get(path).traits.size()).mapToObj(index -> termLinks.get(path).get("$.traits[" + index + "]"))
                .allMatch(trait -> brings.contains(new Brings(trait, elder)));
        return new Elder(catalogue.page(elder), comesWithIt, asPartner.get(false).getFirst(), asPartner.get(true).getFirst());
    }

    private Joining joining(String path, Ref faction) {
        List<Giver> ways = populations.waysFrom(faction);
        List<TermPrice> prices = terms.get(path).prices;
        return new Joining(IntStream.range(0, prices.size()).filter(index -> !factions.isForbiddenToAll(prices.get(index).way))
                .mapToObj(index -> price(prices.get(index), termLinks.get(path).get("$.prices[" + index + "].key"))).toList(),
                ways.stream().flatMap(way -> way.factions().stream()).distinct().map(catalogue::withKey).sorted(Ref.BY_NAME).toList(),
                ways.stream().flatMap(way -> way.closedBy().stream()).distinct().toList());
    }

    /** @param formula the record behind the rule */
    private Price price(TermPrice price, @Nullable String formula) {
        String amount = Optional.ofNullable(price.words).or(() -> Optional.ofNullable(price.amount).map(BigDecimal::toPlainString))
                .orElseThrow(() -> new IllegalStateException("has a price without an amount"));
        Way way = Json.word(Way.values(), price.way);
        return new Price(way, amount, costs.currency(price.resource), price.eachTurn, rises.of(formula, amount), winningOver.changesOf(way));
    }

    /** Its people bring it with one of their steps. */
    private static List<BuildingRow> broughtBy(List<Population> people, Cities cities, Things things) {
        List<Ref> opened = people.stream().flatMap(Population::opens).toList();
        return BuildingRow.of(cities.buildings().stream().filter(building -> opened.contains(building.ref())).toList(), cities, things);
    }
}
