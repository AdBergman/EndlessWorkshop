package ewshop.domain.codex;

import ewshop.domain.Active;
import ewshop.domain.Ref;
import ewshop.domain.faction.Population;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * What only the Codex asks of the game file.
 *
 * @param named                in a place that could give it, by a record that perhaps no player ever meets
 * @param rulesOfBattle        abilities that nobody has: the game applies them to every unit
 * @param actives              how an ability is used in a battle; one that always works is not here
 * @param does                 what an ability does in a battle; not here when it does none of it
 * @param points               what a trait costs in a faction that the player puts together
 * @param eras                 that an Era effect comes with
 * @param council              who has an effect in the Council and no page of their own
 * @param councilors           the kind of Councilor that an effect makes, such as Economic Councilor, by the key of the effect
 * @param notInTheStandardGame ways to win that the settings of the standard game do not have
 * @param sameAction           the file has several entries for one action of the player: the one that stands for all, by each of them
 * @param vision               how far a unit sees, in tiles
 * @param baseFoodCost         what the first of a population costs a City. Not here for one that no Food makes
 * @param peopleOfNoFaction    the populations that no faction begins with or brings
 * @param values               what each thing changes, as the file has it
 * @param inTheGame            where some of the game's texts have another name for a thing, or an explanation that is not true any more
 * @param drafts               the game has a text about these, and marks it as not finished. Nobody can say whether it is true
 */
public record Facts(Map<Ref, Status> statuses, List<Relation> relations, Set<Ref> named, Set<Ref> rulesOfBattle, Map<Ref, Active> actives,
                    Map<Ref, Set<Does>> does, Map<Ref, Integer> points, Map<Ref, Integer> eras, Map<Ref, CouncilPeople> council,
                    Map<String, String> councilors, Set<Ref> notInTheStandardGame, Map<Ref, Ref> sameAction, Map<Ref, Integer> vision, Map<Ref, Integer> baseFoodCost,
                    List<Population> peopleOfNoFaction, Map<Ref, List<FileValue>> values, Set<Ref> drafts,
                    Map<Ref, AsTheGameHasIt> inTheGame) {}
