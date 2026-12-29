package ewshop.gamefile;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toList;
import static java.util.stream.Collectors.toSet;

import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.domain.codex.Relation;
import ewshop.domain.codex.Relation.Way;
import ewshop.domain.codex.Relation.When;
import java.util.Collection;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/**
 * Reads who has a thing, what gives it and what asks for it. Every field here means one of the three. That a record names another one is not
 * enough: it can also forbid it, or only show it.
 */
final class RelationReader {
    /** A path to victory, and what it gives who follows it: from the start, and later. */
    private static final String TRAITS_OF_PATHS = """
            SELECT path AS by, to_path AS of FROM derived_links
            WHERE field = 'victoryPath' AND (place LIKE '$.traits[%' OR place LIKE '$.keyBeatTraits[%')
            ORDER BY path, place DESC
            """;

    /**
     * What some record names in a place that could give it. That a thing is asked for, is weaker than another or stands in a text, does not say
     * that anybody gets it.
     */
    private static final String NAMED = """
            SELECT DISTINCT to_path FROM edges
            WHERE proof = 'proven' AND to_path IS NOT NULL AND from_path <> to_path AND from_category NOT LIKE 'StaticDataTooltipDefinition%'
              AND json_pointer NOT LIKE '/InhibitedByStatus/%' AND json_pointer NOT LIKE '/CancelOnApplyStatus/%'
              AND json_pointer NOT LIKE '/DisabledLowerAbilities/%' AND json_pointer NOT LIKE '/ForbiddenFactionTrait/%'
              AND json_pointer NOT LIKE '/%Prerequisite%'
            """;

    private static final String LINKS = """
            SELECT * FROM (
                SELECT id, from_path AS by, to_path AS of, substr(json_pointer, 1, instr(substr(json_pointer, 2), '/')) AS field
                FROM edges WHERE proof = 'proven' AND to_path IS NOT NULL)
            WHERE field IN (:fields)
            ORDER BY id
            """;

    /** An item names the abilities that it gives in a list without a field. */
    private static final String ABILITIES_OF_ITEMS = """
            SELECT item.from_path AS by, item.to_path AS of
            FROM edges item JOIN derived_fields kind ON kind.path = item.from_path AND kind.field = 'recordKind'
            WHERE kind.value ->> '$.kind' = 'equipment' AND item.to_category LIKE 'UnitAbility%' AND item.proof = 'proven'
              AND item.json_pointer LIKE '/serializationData/%'
            ORDER BY item.id
            """;

    private static final String GIFTS = """
            SELECT gives.path AS by, link.to_path AS of, effect.value ->> '$.effect' AS effect
            FROM derived_fields gives, json_each(gives.value) list, json_each(list.value, '$.effects') effect
            JOIN derived_links link ON link.path = gives.path AND link.field = 'gives'
                AND link.place LIKE '$[' || list.key || '].effects[' || effect.key || '].records[%'
            WHERE gives.field = 'gives'
            ORDER BY gives.path, list.key, effect.key, link.place
            """;

    /** An action that has to be unlocked is named by the title that the player sees. CROSS: the few gifts first, and then their actions. */
    static final String ACTIONS = """
            SELECT DISTINCT gives.path AS by, action.from_path AS of
            FROM derived_fields gives, json_each(gives.value) list, json_each(list.value, '$.effects') effect, json_each(effect.value, '$.names') name
            CROSS JOIN edges action ON action.proof = 'proven' AND action.from_category = 'ActionTypeUIMappers'
                AND action.json_pointer = '/RawTitle' AND action.to_key = name.value ->> '$.title'
            WHERE gives.field = 'gives' AND effect.value ->> '$.effect' = 'SimulationEventEffect_UnlockAction'
            ORDER BY gives.path, action.from_path
            """;

    /** What a faction thinks of another one from the start. */
    private static final String OPINIONS_OF_FACTIONS = """
            SELECT from_path AS by, to_path AS of FROM edges
            WHERE proof = 'proven' AND from_category LIKE 'FactionAffinity%' AND to_category = 'PublicOpinionStatusDefinition'
            """;

    /** The affinity of a faction and some of its traits have no page, and what they give belongs to the faction. */
    private static final String PARTS_OF_FACTIONS = """
            SELECT from_path AS by, to_path AS of FROM edges
            WHERE proof = 'proven' AND from_category = 'FactionDefinition'
              AND (json_pointer LIKE '/TraitReferences/%' OR json_pointer LIKE '/FactionAffinityReference/%')
            """;

    /**
     * An ability or a trait can wait for something to happen, and only the record of that says which status comes then. The effect stands in the
     * same list, before the status, and the turns behind it: -1 where the status itself says them.
     */
    private static final String STATUSES_OF_EVENTS = """
            SELECT holder.from_path AS by, status.to_path AS of, (
                SELECT node.value ->> '$.Data' FROM records event, json_each(event.json, '$.serializationData.SerializationNodes') node
                WHERE event.path = status.from_path AND node.value ->> '$.Data' LIKE '%.SimulationEventEffect%'
                    AND node.key < CAST(substr(status.json_pointer, length('/serializationData/SerializationNodes/') + 1) AS INTEGER)
                ORDER BY node.key DESC LIMIT 1) AS effect, (
                SELECT CAST(node.value ->> '$.Data' AS INTEGER)
                FROM records event, json_each(event.json, '$.serializationData.SerializationNodes') node
                WHERE event.path = status.from_path AND node.value ->> '$.Name' = 'Duration'
                    AND node.key > CAST(substr(status.json_pointer, length('/serializationData/SerializationNodes/') + 1) AS INTEGER)
                ORDER BY node.key LIMIT 1) AS turns
            FROM edges status JOIN edges holder ON holder.to_path = status.from_path
            WHERE status.proof = 'proven' AND holder.proof = 'proven' AND status.json_pointer LIKE '/serializationData/SerializationNodes/%'
              AND (status.from_category LIKE 'UnitAbility%Event%' OR status.from_category = 'EmpireEffectEventDefinition')
              AND status.to_path IN (SELECT path FROM derived_fields WHERE field = 'statusScope')
            """;

    /** What lies there, and what digs it up. Other places of a map name a resource too, but only a deposit has a page. */
    private static final String DEPOSITS = """
            SELECT from_path AS by, to_path AS of FROM edges
            WHERE proof = 'proven' AND to_path IS NOT NULL AND json_pointer LIKE '/ResourceDefinitionReference/%'
            UNION ALL
            SELECT to_path, from_path FROM edges
            WHERE proof = 'proven' AND to_path IS NOT NULL AND from_category = 'ExtractorDefinition'
              AND json_pointer LIKE '/PointOfInterestPrerequisite/%'
            """;

    private static final List<String> HAS = List.of("/OwnAbilityReferences", "/AttackSkill", "/UnitClass", "/CouncilorEffect", "/PartnerEffect",
            "/TraitReferences", "/ProtectorateTraits", "/Traits", "/Population");

    /** What an action of a faction leaves on somebody, and the Population that it makes. Other actions only move one that is there already. */
    private static final List<String> GIVES = List.of("/RelatedStatuses", "/ObservatoryStatusToApply", "/CityStatus",
            "/ForcedToHomelessPopulationStatus", "/PopulationToAddDefinition");
    /** Of an ability, only the best one works. */
    private static final List<String> TAKES_AWAY = List.of("/DisabledLowerAbilities");
    private static final Map<String, When> TREATIES = Map.of("/OtherAcceptedTreatyStatus", When.SIGNED,
            "/OtherCancelledTreatyStatus", When.CANCELLED);

    private static final Set<Kind> HELD = EnumSet.of(Kind.ABILITY, Kind.TRAIT);
    private static final String EFFECT = "SimulationEventEffect_";

    /** Whether somebody gets what the effect names. Units and items have a page that says where they come from. */
    private static final Map<String, Boolean> IS_A_GIFT = Map.ofEntries(
            Map.entry("AddEmpirePermanentFactionTrait", true), Map.entry("AddEmpireRelationStatus", false),
            Map.entry("AddEmpireUnitAbility", true), Map.entry("AddHeroTrait", true), Map.entry("AddOrRemoveAmbassyStatus", false),
            Map.entry("AddUnitsToStartingArmy", true), Map.entry("ApplyCostModifier", true), Map.entry("ApplyMinorRelationDescriptor", false),
            Map.entry("ApplyUnitAbilityOnHero", true), Map.entry("DiscoverResource", false), Map.entry("GiveCourtesan", true),
            Map.entry("LootEquipment", false), Map.entry("ProhibitConstructibles", false),
            Map.entry("SimulationEventEffectNarrativeSpawner_SpawnArmy", false),
            Map.entry("UnlockConstructible", true), Map.entry("UnlockEmpireAction", true), Map.entry("UnlockTechnology", true));

    private static final String APPLIES_A_STATUS = "ApplyStatus";

    private record Link(String by, String of) {}

    private record FieldLink(String by, String of, String field) {}

    /** @param effect the game's name for what happens with it */
    private record Gift(String by, String of, @Nullable String effect) {}

    private record AfterAnEvent(String by, String of, @Nullable String effect, @Nullable Integer turns) {}

    private final Export export;
    private final Catalogue catalogue;
    private final TraitReader traits;

    RelationReader(Export export, Catalogue catalogue, TraitReader traits) {
        this.export = export;
        this.catalogue = catalogue;
        this.traits = traits;
    }

    List<Relation> read() {
        List<String> fields = Stream.of(HAS, GIVES, TAKES_AWAY, TREATIES.keySet()).flatMap(Collection::stream).toList();
        Map<String, List<FieldLink>> links = export.sql(LINKS).param("fields", fields).query(FieldLink.class).stream()
                .collect(groupingBy(FieldLink::field));
        Stream<Relation> has = HAS.stream().flatMap(field -> of(field, links, Way.HAS));
        Stream<Relation> gives = GIVES.stream().flatMap(field -> of(field, links, Way.GIVES));
        Stream<Relation> takesAway = TAKES_AWAY.stream().flatMap(field -> of(field, links, Way.TAKES_AWAY));
        Stream<Relation> treaties = TREATIES.entrySet().stream().sorted(Map.Entry.comparingByKey())
                .flatMap(field -> of(field.getKey(), links, Way.GIVES).map(one -> one.toBuilder().when(Optional.of(field.getValue())).build()));
        Stream<Relation> asks = traits.whatAsksForThem().flatMap(one -> relation(one.trait(), Way.NEEDS, one.thing()));
        Map<String, List<String>> factions = export.sql(PARTS_OF_FACTIONS).query(Link.class).stream()
                .collect(groupingBy(Link::of, mapping(Link::by, toList())));
        return Stream.of(has, items(), paths(), deposits(), gives, gifts(factions), given(ACTIONS, "action that has to be unlocked", factions), powers(factions),
                given(OPINIONS_OF_FACTIONS, "opinion of a faction from the start", factions), afterAnEvent(), takesAway,
                        treaties, asks)
                .flatMap(all -> all).distinct().toList();
    }

    private Stream<Relation> of(String field, Map<String, List<FieldLink>> links, Way way) {
        List<Relation> found = links.getOrDefault(field, List.of()).stream()
                .flatMap(link -> relation(link.of, way, link.by)).toList();
        export.bad().reportIfNone("link in the field " + field, found.stream());
        return found.stream();
    }

    /** Every thing that something names, whether or not a player can get that. */
    Set<Ref> named() {
        return export.sql(NAMED).query(String.class).stream().flatMap(path -> catalogue.at(path).stream()).collect(toSet());
    }

    private Stream<Relation> paths() {
        List<Relation> found = export.sql(TRAITS_OF_PATHS).query(Link.class).stream()
                .flatMap(link -> relation(link.of, Way.GIVES, link.by)).toList();
        export.bad().reportIfNone("trait of a path to victory", found.stream());
        return found.stream();
    }

    private Stream<Relation> deposits() {
        List<Relation> found = export.sql(DEPOSITS).query(Link.class).stream().flatMap(link -> relation(link.of, Way.GIVES, link.by)).toList();
        export.bad().reportIfNone("resource of a deposit", found.stream());
        return found.stream();
    }

    private Stream<Relation> items() {
        List<Relation> found = export.sql(ABILITIES_OF_ITEMS).query(Link.class).stream()
                .flatMap(link -> relation(link.of, Way.HAS, link.by)).toList();
        export.bad().reportIfNone("ability of an item", found.stream());
        return found.stream();
    }

    /** An ability or a trait that something gives is one that it has. */
    private Stream<Relation> gifts(Map<String, List<String>> factions) {
        List<Relation> found = export.sql(GIFTS).query(Gift.class).stream().flatMap(gift -> catalogue.at(gift.of).stream()
                .flatMap(of -> whoGives(gift.by, factions).filter(_ -> isAGift(gift))
                        .flatMap(by -> relation(gift.of, HELD.contains(of.kind()) ? Way.HAS : Way.GIVES, by)))).toList();
        export.bad().reportIfNone("gift with a page", found.stream());
        return found.stream();
    }

    private Stream<Relation> given(String sql, String what, Map<String, List<String>> factions) {
        List<Relation> found = export.sql(sql).query(Link.class).stream()
                .flatMap(link -> whoGives(link.by, factions).flatMap(by -> relation(link.of, Way.GIVES, by))).toList();
        export.bad().reportIfNone(what, found.stream());
        return found.stream();
    }

    private Stream<Relation> powers(Map<String, List<String>> factions) {
        return catalogue.powers().owners().stream().flatMap(link -> whoGives(link.by(), factions).flatMap(by -> relation(link.of(), Way.GIVES, by)));
    }

    private Stream<String> whoGives(String path, Map<String, List<String>> factions) {
        return catalogue.at(path).isPresent() ? Stream.of(path).filter(by -> catalogue.listedAt(by).isPresent())
                : factions.getOrDefault(path, List.of()).stream();
    }

    private boolean isAGift(Gift gift) {
        return export.bad().leaveOutIfBad(gift.by, "gift", () -> Json.word(IS_A_GIFT, gift.effect.replace(EFFECT, ""))).orElse(false);
    }

    private Stream<Relation> afterAnEvent() {
        List<Relation> found = export.sql(STATUSES_OF_EVENTS).query(AfterAnEvent.class).stream()
                .filter(link -> link.effect != null && link.effect.contains(EFFECT + APPLIES_A_STATUS))
                .flatMap(link -> relation(link.of, Way.GIVES, link.by).map(one ->
                        one.toBuilder().turns(Optional.ofNullable(link.turns).filter(turns -> turns > 0)).build())).toList();
        export.bad().reportIfNone("status that an ability brings when something happens", found.stream());
        return found.stream();
    }

    /** Only between two things that a player can meet. An ability that the lists leave out can still be one that a class of units has. */
    private Stream<Relation> relation(String of, Way way, String by) {
        return catalogue.at(of).stream().flatMap(thing -> catalogue.listedAt(by).stream().map(other -> Relation.of(thing, way, other)));
    }
}
