package ewshop.domain;

/** Everything that has a page of its own. */
public enum Kind {
    ABILITY,
    ACTION,
    BATTLE_SKILL,
    CONSTRUCTION_ACTION,
    COST_MODIFIER,
    COUNCILOR_EFFECT,
    DEED,
    DISTRICT,
    EQUIPMENT,
    ERA_EFFECT,
    EXTRACTOR,
    FACTION_ACTION,
    HERO,
    HERO_SKILL,
    HERO_SKILL_TREE,
    IMPROVEMENT,
    MAJOR_FACTION,
    MINOR_FACTION,
    NARRATIVE_EVENT,
    NATURAL_WONDER,
    NOTABLE,
    PARTNER_EFFECT,
    POINT_OF_INTEREST,
    POPULATION,
    QUEST,
    RESOURCE,
    RESOURCE_DEPOSIT,
    STATUS,
    TECHNOLOGY,
    /** A word that the game's own glossary explains, such as Army or Dust. */
    TERM,
    TERRAIN,
    TRAIT,
    TREATY,
    UNIT,
    UNIT_CLASS,
    VICTORY_CONDITION,
    VICTORY_PATH;

    private final String word = CamelCase.of(this);

    /** The word for it in answers: {@code majorFaction}. */
    @Override
    public String toString() {
        return word;
    }
}
