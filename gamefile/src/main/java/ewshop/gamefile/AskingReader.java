package ewshop.gamefile;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toSet;

import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.domain.codex.Relation;
import ewshop.domain.codex.Relation.Way;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** Reads what is different when a thing is there: a condition, a task or the reach of an effect names it. The words are those of the export. */
final class AskingReader {
    /**
     * Every condition stands in a list, and one of its fields names what it is about. Left out is what never happens, by itself or
     * because the whole list never holds, what the game does not look at, and what is only said in a talk. A part of a battle that does nothing
     * but bring, spread or end the same status asks for it too, but that is told already. So is the trait or the affinity that a treaty needs.
     */
    private static final String CONDITIONS = """
            WITH named AS (
                SELECT link.path, link.field, link.to_path, whole.value, link.place, instr(link.place, 'onditions[') AS list,
                    substr(link.place, 1, nullif(instr(link.place, '.conditions['), 0) - 1) AS whole_list,
                    substr(link.place, 1, instr(link.place, ']')) AS part
                FROM derived_links link JOIN derived_fields whole ON whole.path = link.path AND whole.field = link.field
                WHERE link.field IN ('battleEffects', 'narrativeEvent', 'questFlow', 'treatyTerms') AND link.place LIKE '%onditions[%'
                    AND link.place NOT LIKE '%.windows%'
                    AND (link.place LIKE '%].status' OR link.place LIKE '%].descriptor' OR link.place LIKE '%].trait' OR link.place LIKE '%].records[%')),
            asked AS (
                SELECT named.*, json_extract(value, substr(place, 1, list + instr(substr(place, list), ']') - 1)) AS condition FROM named)
            SELECT DISTINCT path AS by, to_path AS of, condition ->> '$.plain' AS words, place LIKE '%.failureConditions[%' AS says_that_it_fails,
                field = 'battleEffects' AS in_battle
            FROM asked
            WHERE coalesce(condition ->> '$.notChecked', condition ->> '$.here', condition ->> '$.never',
                    json_extract(value, whole_list || '.never')) IS NULL
                AND (field <> 'treatyTerms' OR condition ->> '$.absent' OR condition ->> '$.type' IN ('technology', 'treaty'))
                AND (field <> 'battleEffects' OR json_extract(value, part || '.never') IS NULL AND EXISTS (
                    SELECT 1 FROM json_each(json_extract(asked.value, asked.part || '.effects')) does
                    WHERE does.value ->> '$.never' IS NULL AND (does.value ->> '$.kind' NOT IN ('addStatus', 'removeStatus') OR NOT EXISTS (
                        SELECT 1 FROM derived_links same WHERE same.path = asked.path AND same.field = asked.field AND same.to_path = asked.to_path
                            AND same.place LIKE part || '.effects[' || does.key || '].records[%'))))
            ORDER BY path, place
            """;

    /** What a quest wants done or paid, and the traits on which a reward depends. The page of the quest has the sentence. */
    private static final String TASKS = """
            SELECT DISTINCT path AS by, to_path AS of FROM derived_links
            WHERE field = 'questFlow' AND (place LIKE '$.choices[%].completion[%.records[%' OR place LIKE '$.choices[%].completion[%.price[%].record'
                OR place LIKE '$.choices[%Rewards[%].onlyIf.traits[%].trait')
            ORDER BY path, place
            """;

    private static final String CLOSED = """
            SELECT path AS by, to_path AS of FROM derived_links WHERE field = 'questFlow' AND place LIKE '$.story.closedBy[%'
            UNION ALL
            SELECT from_path, to_path FROM edges WHERE proof = 'proven' AND to_path IS NOT NULL AND json_pointer LIKE '/ForbiddenFactionTrait/%'
            """;

    /** An effect works only on what carries a mark, such as Farms. */
    private static final String MARKS = """
            SELECT DISTINCT from_path AS by, to_path AS of FROM edges
            WHERE proof = 'proven' AND to_path IS NOT NULL AND json_pointer LIKE '/Effects/%/Path/Validations/%'
            ORDER BY id
            """;

    private record Condition(String by, String of, @Nullable String words, boolean saysThatItFails, boolean inBattle) {
        /** "the target has the status Damaged", "Seedbank is not researched", and as a whole sentence "Fails if no unit has the status Sick any more". */
        String sentence() {
            if (words == null || words.isBlank()) {
                throw new IllegalStateException("has no words");
            }
            return Conditions.withChosenThings(saysThatItFails ? words : "If " + words);
        }
    }

    private record Link(String by, String of) {}

    private final Export export;
    private final Catalogue catalogue;
    private final EffectReader effects;
    private final TraitReader traits;
    private final BattleStatusReader battle;

    AskingReader(Export export, Catalogue catalogue, EffectReader effects, TraitReader traits, BattleStatusReader battle) {
        this.export = export;
        this.catalogue = catalogue;
        this.effects = effects;
        this.traits = traits;
        this.battle = battle;
    }

    List<Relation> read() {
        Map<String, Set<Ref>> carriers = byEffect();
        return Stream.of(conditions(carriers), marks(carriers), links(TASKS, "thing that a quest asks for", Way.ASKS_FOR),
                        links(CLOSED, "trait that closes something", Way.NOT_WITH), closedByTraits())
                .flatMap(all -> all).filter(one -> !one.of().equals(one.by())).distinct().toList();
    }

    /** Who has an effect. A part of an ability has it as well, and is no thing of its own. */
    private Map<String, Set<Ref>> byEffect() {
        return catalogue.all().stream().filter(entry -> !battle.isAPart(entry.path()))
                .flatMap(entry -> effects.behind(entry.path()).map(effect -> Map.entry(effect, entry.ref())))
                .collect(groupingBy(Map.Entry::getKey, mapping(Map.Entry::getValue, toSet())));
    }

    private Stream<Relation> conditions(Map<String, Set<Ref>> carriers) {
        List<Condition> found = export.sql(CONDITIONS).query(Condition.class).list();
        export.bad().reportIfNone("condition about a thing", found.stream());
        return found.stream().flatMap(one -> export.bad().leaveOutIfBad(one.by, "condition about a thing", () -> relations(one, carriers)).stream())
                .flatMap(List::stream);
    }

    private List<Relation> relations(Condition one, Map<String, Set<Ref>> carriers) {
        Optional<String> words = Optional.of(one.sentence());
        return named(one.of, carriers).flatMap(of -> (one.inBattle ? battle.abilities(one.by) : listed(one.by))
                .map(by -> Relation.start(of, Way.ASKS_FOR, by).words(words).build())).toList();
    }

    private Stream<Relation> marks(Map<String, Set<Ref>> carriers) {
        List<Link> found = export.sql(MARKS).query(Link.class).list();
        export.bad().reportIfNone("effect that works only on some things", found.stream());
        return found.stream().flatMap(one -> named(one.of, carriers).flatMap(of -> carriers.getOrDefault(one.by, Set.of()).stream()
                .map(by -> Relation.of(of, Way.ASKS_FOR, by))));
    }

    /** A mark that only one thing carries stands for this thing. One that many carry stands for a group, and the game has no page for that. */
    private Stream<Ref> named(String path, Map<String, Set<Ref>> carriers) {
        Optional<Ref> itself = catalogue.at(path);
        Set<Ref> all = carriers.getOrDefault(path, Set.of());
        return itself.isPresent() ? itself.stream() : all.stream().filter(_ -> all.size() == 1);
    }

    private Stream<Relation> links(String sql, String what, Way way) {
        List<Relation> found = export.sql(sql).query(Link.class).stream()
                .flatMap(link -> catalogue.at(link.of).stream().flatMap(of -> listed(link.by).map(by -> Relation.of(of, way, by)))).toList();
        export.bad().reportIfNone(what, found.stream());
        return found.stream();
    }

    private Stream<Relation> closedByTraits() {
        return catalogue.listed(Kind.TRAIT).stream()
                .flatMap(trait -> traits.closes(trait.path()).stream().map(thing -> Relation.of(trait.ref(), Way.NOT_WITH, thing)));
    }

    private Stream<Ref> listed(String path) {
        return catalogue.listedAt(path).stream();
    }
}
