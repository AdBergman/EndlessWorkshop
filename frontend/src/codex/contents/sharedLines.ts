import type { KindRow } from "@/game/codexTypes";
import type { EffectLine } from "@/game/types";

const isSame = (one: EffectLine) => {
  const words = JSON.stringify(one);
  return (other: EffectLine) => JSON.stringify(other) === words;
};

const isHeading = ({ text }: EffectLine) => !!text.at(-1)?.text?.trimEnd().endsWith(":");

/**
 * What every row of a list says, such as the Haven of all companions: it hides what tells them apart. Only where each of them says something
 * else as well, and never a line that needs the one before it.
 */
export function sharedLines(rows: KindRow[]): EffectLine[] {
  if (rows.length < 2) return [];
  const shared = (rows[0].effects ?? []).filter(
    (line) => !line.under && !isHeading(line) && rows.every(({ effects = [] }) => effects.some(isSame(line))),
  );
  return rows.every(({ effects = [] }) => effects.length > shared.length) ? shared : [];
}

export const withoutShared = (effects: EffectLine[], shared: EffectLine[]) => effects.filter((line) => !shared.some(isSame(line)));
