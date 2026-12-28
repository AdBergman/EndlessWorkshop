import type { FactionTrait } from "@/game/factionTypes";
import { EffectLines, GameText } from "@/game/GameText";
import { NotKnown } from "@/game/NotKnown";
import type { EffectLine } from "@/game/types";
import { Rows } from "./Rows";

export const Traits = ({ traits }: { traits: FactionTrait[] }) => (
  <Rows rows={traits.map((trait) => ({ title: trait.ref.name, content: <WhatItDoes trait={trait} /> }))} />
);

/** What the game says about a trait, its lines, and the statuses that they name. */
export function WhatItDoes({ trait: { text, effects, statuses } }: { trait: FactionTrait }) {
  return (
    <>
      {text && (
        <p>
          <GameText text={text} />
        </p>
      )}
      <AllEffects effects={effects} />
      {!text && effects.length === 0 && <NotKnown />}
      {statuses.map((status) => (
        <div key={status.ref.key}>
          <strong>{status.ref.name}</strong>
          <EffectLines effects={status.effects} />
        </div>
      ))}
    </>
  );
}

/** What the game shows, and then what it does without showing it. */
export function AllEffects({ effects }: { effects: EffectLine[] }) {
  const shown = effects.filter((line) => !line.notInTooltip);
  const hidden = effects.filter((line) => line.notInTooltip);
  return (
    <>
      {shown.length > 0 && <EffectLines effects={shown} />}
      {hidden.length > 0 && (
        <div>
          <small>The game does not show this:</small>
          <EffectLines effects={hidden} />
        </div>
      )}
    </>
  );
}
