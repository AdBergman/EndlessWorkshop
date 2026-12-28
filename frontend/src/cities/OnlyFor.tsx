import { FactionDot } from "@/game/FactionDot";
import type { Ref } from "@/game/types";

/** "Only Aspects", in words and with its colour. Nothing where several factions can have a building. */
export function OnlyFor({ building: { onlyFor }, then }: { building: { onlyFor: Ref[] }; then?: string }) {
  if (onlyFor.length !== 1) return then;
  return (
    <>
      <FactionDot faction={onlyFor[0]} />
      Only {onlyFor[0].name}
      {then && ` · ${then}`}
    </>
  );
}
