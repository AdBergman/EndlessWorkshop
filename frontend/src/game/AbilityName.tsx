import type { ReactNode } from "react";
import { Hint } from "@/parts/Hint";
import { EffectLines } from "./GameText";
import type { EffectLine, Ref } from "./types";

interface AbilityNameProps {
  ability: Ref;
  effects: EffectLine[];
  /** Not optional, so that no page forgets it: without them an ability can be a name with nothing below it. */
  never: EffectLine[] | undefined;
  children?: ReactNode;
}

/** An ability in the table: what it does shows on pointing at it. The inspector shows it without pointing. */
export function AbilityName({ ability, effects, never, children = ability.name }: AbilityNameProps) {
  const content = (
    <>
      <strong>{ability.name}</strong>
      <EffectLines effects={effects} never={never} />
    </>
  );
  return <Hint content={content}>{children}</Hint>;
}
