import { EffectLines } from "@/game/GameText";
import type { EffectLine, Ref } from "@/game/types";
import { Hint } from "@/parts/Hint";

/** An ability in the table: what it does shows on pointing at it. The inspector shows it without pointing. */
export function AbilityName({ ability, effects }: { ability: Ref; effects: EffectLine[] }) {
  const content = (
    <>
      <strong>{ability.name}</strong>
      <EffectLines effects={effects} />
    </>
  );
  return <Hint content={content}>{ability.name}</Hint>;
}
