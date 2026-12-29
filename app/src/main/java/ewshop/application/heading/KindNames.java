package ewshop.application.heading;

import ewshop.application.codex.Entry;
import ewshop.domain.Kind;
import ewshop.domain.codex.Status;
import ewshop.domain.codex.Status.On;

/** What a player calls a thing of a kind. The game has other words for some. The same as in {@code frontend/src/game/kinds.ts}. */
public record KindNames(String one, String all) {

    public static KindNames of(Kind kind) {
        return switch (kind) {
            case ABILITY -> new KindNames("Ability", "Abilities");
            case ACTION -> withS("Action");
            case BATTLE_SKILL -> withS("Battle skill");
            case CONSTRUCTION_ACTION -> withS("Construction action");
            case COST_MODIFIER -> withS("Price change");
            case COUNCILOR_EFFECT -> withS("Council effect");
            case DEED -> withS("Deed");
            case DISTRICT -> withS("District");
            case EQUIPMENT -> new KindNames("Equipment", "Equipment");
            case ERA_EFFECT -> withS("Era effect");
            case EXTRACTOR -> withS("Extractor");
            case FACTION_ACTION -> withS("Faction action");
            case HERO -> new KindNames("Hero", "Heroes");
            case HERO_SKILL -> new KindNames("Hero's skill", "Skills");
            case HERO_SKILL_TREE -> withS("Skill tree");
            case IMPROVEMENT -> withS("Improvement");
            case MAJOR_FACTION -> withS("Faction");
            case MINOR_FACTION -> withS("Minor faction");
            case NARRATIVE_EVENT -> withS("Event");
            case NATURAL_WONDER -> withS("Natural wonder");
            case NOTABLE -> withS("Notable");
            case PARTNER_EFFECT -> withS("Companion effect");
            case POINT_OF_INTEREST -> new KindNames("Anomaly", "Anomalies");
            case POPULATION -> withS("Population");
            case QUEST -> withS("Quest");
            case RESOURCE -> withS("Resource");
            case RESOURCE_DEPOSIT -> withS("Resource deposit");
            case STATUS -> new KindNames("Status", "Statuses");
            case TECHNOLOGY -> new KindNames("Technology", "Technologies");
            case TERM -> withS("Word");
            case TERRAIN -> withS("Terrain");
            case TRAIT -> withS("Trait");
            case TREATY -> new KindNames("Treaty", "Treaties");
            case UNIT -> withS("Unit");
            case UNIT_CLASS -> new KindNames("Unit class", "Unit classes");
            case VICTORY_CONDITION -> new KindNames("Goal of a path", "Goals of the paths");
            case VICTORY_PATH -> new KindNames("Path to victory", "Paths to victory");
        };
    }

    private static KindNames withS(String one) {
        return new KindNames(one, one + "s");
    }

    /** "A Hero's skill", "An Ability". */
    public static String aThingOf(Kind kind) {
        if (kind == Kind.EQUIPMENT) {
            return "A piece of equipment";
        }
        String one = of(kind).one;
        return ("AEIO".indexOf(one.charAt(0)) >= 0 ? "An " : "A ") + one;
    }

    /** For one thing its entry says more: an ability without a use of its own always works, and the game calls that a Passive Skill. */
    public static String of(Entry entry) {
        if (entry.status().isPresent()) {
            return of(entry.status().get());
        }
        if (entry.active().isPresent()) {
            return "Active Skill";
        }
        if (entry.ruleOfBattle()) {
            return "Rule of battle";
        }
        return switch (entry.ref().kind()) {
            case ABILITY -> "Passive Skill";
            case TERM -> "Word of the game";
            default -> of(entry.ref().kind()).one;
        };
    }

    public static String of(Status status) {
        if (status.on() == On.PUBLIC_OPINION) {
            return "Reason of public opinion";
        }
        return status.good() ? "Status" : "Negative status";
    }
}
