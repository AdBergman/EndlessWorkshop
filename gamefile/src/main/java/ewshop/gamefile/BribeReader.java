package ewshop.gamefile;

import ewshop.domain.Heroes;
import ewshop.domain.Kind;
import ewshop.domain.Ref;
import ewshop.domain.SkillTree;
import ewshop.domain.faction.WinningOver.BribeSkill;
import ewshop.domain.faction.WinningOver.FreeBribe;
import ewshop.domain.faction.WinningOver.Learner;
import java.util.Collections;
import java.util.List;
import java.util.Optional;
import java.util.regex.Pattern;
import java.util.stream.Stream;

/** Reads what makes the bribe of a village cheaper beside technologies and traits: Coral, and the hero who leads the army. */
final class BribeReader {
    /** The game says it of a village in front of the player: "Coral has encroached on this Village, allowing Aspect Empires to bribe it for free." */
    private static final String FREE_BRIBE = "SELECT text FROM texts WHERE text_key = '%InvoiceContextFlagFreeCostFromCoralPresenceDescription'";
    private static final Pattern LINK = Pattern.compile("<a=(\\w+)>");

    /** A skill of a hero gives an ability, and that lowers the factor in the rule for the price. */
    private static final String BRIBE_SKILLS = """
            SELECT DISTINCT skill.key FROM derived_links gives
            JOIN derived_fields skill ON skill.path = gives.path AND skill.field = 'recordKind' AND skill.value ->> '$.kind' = 'heroSkill'
            JOIN edges applies ON applies.from_path = gives.to_path AND applies.json_pointer LIKE '/DescriptorReferences/%' AND applies.proof = 'proven'
            JOIN records effect ON effect.path = applies.to_path, json_each(effect.json, '$.Effects') part,
                json_each(part.value, '$.PropertyEffects') change
            WHERE gives.field = 'gives' AND change.value ->> '$.TargetProperty' = 'ArmyBribeActionCostMultiplier'
            """;

    private final Export export;
    private final Catalogue catalogue;
    private final Factions factions;

    BribeReader(Export export, Catalogue catalogue, Factions factions) {
        this.export = export;
        this.catalogue = catalogue;
        this.factions = factions;
    }

    Optional<FreeBribe> free() {
        Optional<FreeBribe> free = export.sql(FREE_BRIBE).query(String.class).optional().flatMap(this::freeBribe);
        export.bad().reportIfNone("word about a bribe that costs nothing", free.stream());
        return free;
    }

    /** The text links to what has to be there, and to the affinity of those who may do it. */
    private Optional<FreeBribe> freeBribe(String text) {
        List<String> links = LINK.matcher(text).results().map(link -> link.group(1)).toList();
        List<String> who = factions.major().stream().filter(faction -> factions.traitsOf(faction).stream()
                .anyMatch(trait -> links.stream().anyMatch(link -> trait.endsWith("/" + link + ".json")))).toList();
        return links.stream().flatMap(link -> Stream.ofNullable(catalogue.byKey().get(link))).filter(ref -> ref.kind() == Kind.TERM).findFirst()
                .filter(_ -> !who.isEmpty()).map(where -> new FreeBribe(where, factions.onlyFor(who)));
    }

    List<BribeSkill> skills(Heroes heroes) {
        List<BribeSkill> skills = export.sql(BRIBE_SKILLS).query(String.class).stream().flatMap(key -> bribeSkill(key, heroes).stream()).toList();
        export.bad().reportIfNone("skill that makes a bribe cheaper", skills.stream());
        return skills;
    }

    /** Empty for a skill that no hero of the game can have. */
    private static Optional<BribeSkill> bribeSkill(String key, Heroes heroes) {
        List<Ref> trees = heroes.trees().stream().filter(tree -> tree.levels().stream().flatMap(level -> level.skills().stream())
                .anyMatch(skill -> skill.key().equals(key))).map(SkillTree::ref).toList();
        List<Learner> having = heroes.heroes().stream().filter(hero -> !Collections.disjoint(hero.trees(), trees)).map(hero -> new Learner(hero.ref(), hero.faction())).toList();
        return heroes.skills().stream().filter(skill -> skill.ref().key().equals(key) && !having.isEmpty()).findFirst()
                .map(skill -> new BribeSkill(skill.ref(), skill.effects(), having));
    }
}
