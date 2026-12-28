import type { MinorFactionLine } from "@/game/factionTypes";
import { search } from "@/game/sentences";

/**
 * Looks into all that the table says.
 *
 * @param temper the key of the only one that is wanted
 */
export const findMinorFactions = (factions: MinorFactionLine[], question: string, temper?: string | null) =>
  search(question, factions, (faction) => !temper || faction.temper.key === temper, ({ ref, temper, alliance, populations, buildings, units, unitClasses }) => {
    const who = [ref, temper, ...unitClasses].map(({ name }) => name);
    const built = buildings.flatMap(({ ref, givesUnits, costs }) => [
      ref,
      ...givesUnits.map(({ unit }) => unit),
      ...costs.map(({ currency }) => currency),
    ]);
    const peoples = populations.flatMap(({ effects, collection }) => [...effects, ...(collection.at(0)?.effects ?? [])]);
    return {
      name: ref.name,
      names: [...who, ...[...units, ...built].map(({ name }) => name)],
      who,
      does: [{ ref, effects: [...alliance.flatMap(({ effects }) => effects), ...peoples, ...buildings.flatMap(({ effects }) => effects)] }],
    };
  });
