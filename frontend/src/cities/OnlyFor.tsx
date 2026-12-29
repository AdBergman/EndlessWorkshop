import { Emblem } from "@/game/Emblem";
import { ThingLink } from "@/game/ThingLink";
import type { Ref } from "@/game/types";

/** "Only Aspects", in words and with its colour. Nothing where several factions can have a building. */
export function OnlyFor({ building: { onlyFor } }: { building: { onlyFor: Ref[] } }) {
  if (onlyFor.length !== 1) return null;
  return (
    <>
      <Emblem faction={onlyFor[0]} />
      Only <ThingLink thing={onlyFor[0]} />
    </>
  );
}
