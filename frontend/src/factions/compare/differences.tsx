import type { ReactNode } from "react";
import type { BuildingRow, Form, TechnologyRow } from "@/game/factionTypes";
import { RightLine } from "@/game/GameText";
import { GiftName } from "@/game/GiftName";
import { ThingLink } from "@/game/ThingLink";
import type { EffectLine, Ref } from "@/game/types";
import { UnitsOnce } from "@/game/UnitsOnce";
import { isAmong, lineInWords } from "../words";

/** One line of what a technology or a building is. Two factions with the same key have the same. */
export interface Fact {
  key: string;
  content: ReactNode;
}

/** A name that stands for something else in one faction than in another, with the facts of each. No facts: that faction has nothing of the name. */
export interface Difference {
  name: string;
  facts: Fact[][];
}

/** What these factions have in different forms. What is different only for others, who are not compared, is not there. */
export function differencesOf<Row extends { ref: Ref }>(
  factions: Ref[],
  forms: Form<Row>[],
  factsOf: (row: Row, all: Row[]) => Fact[],
): Difference[] {
  const names = [...new Set(forms.map(({ row }) => row.ref.name))];
  return names.flatMap((name) => {
    const rows = factions.map((faction) => forms.find((form) => form.row.ref.name === name && isAmong(form.factions, faction))?.row);
    const facts = rows.map((row) => (row ? factsOf(row, rows.filter((one) => one !== undefined)) : []));
    const said = new Set(facts.filter((some) => some.length > 0).map((some) => some.map(({ key }) => key).join("\n")));
    return said.size > 1 ? { name, facts } : [];
  });
}

const eraFact = (era: number | undefined): Fact => {
  const words = era === undefined ? "No fixed Era" : `Era ${era}`;
  return { key: words, content: words };
};
const effectFacts = (effects: EffectLine[]): Fact[] =>
  effects.map((line) => ({ key: lineInWords(line), content: <RightLine line={line} /> }));

export const technologyFacts = ({ era, opens, opensToo, effects, gives }: TechnologyRow, all: TechnologyRow[]): Fact[] => {
  // The same name in both cells would look like a mistake. What is different stands among the buildings.
  const hasForms = ({ key, name }: Ref) => all.some((one) => one.opens.some((other) => other.name === name && other.key !== key));
  return [
    eraFact(era),
    ...opens.map((thing) => ({
      key: thing.key,
      content: (
        <>
          Unlocks <ThingLink thing={thing} />
          {hasForms(thing) && ", in another form"}
        </>
      ),
    })),
    ...opensToo.map((name) => ({ key: name, content: `Unlocks ${name}` })),
    ...effectFacts(effects),
    ...gives.map((gift) => ({ key: JSON.stringify(gift), content: <GiftName gift={gift} /> })),
  ];
};

/** What it costs stands on Cities, here as for the unique ones. */
export const buildingFacts = ({ era, effects, givesUnits }: BuildingRow): Fact[] => [
  eraFact(era),
  ...effectFacts(effects),
  ...givesUnits.map((units) => ({
    key: `${units.amount} ${units.unit.key}`,
    content: (
      <>
        Gives <UnitsOnce {...units} />
      </>
    ),
  })),
];
