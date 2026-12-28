import { buildingIcon } from "@/game/buildingIcons";
import type { Building, Resource } from "@/game/cityTypes";
import { pictureOf } from "@/game/helpsWith";
import { textIcon } from "@/game/icons";
import type { YieldKind } from "@/game/types";
import { pictureOfResource } from "./resourceList";

/** Its picture in the game, in the colour of what it is built for: what is asked for, or what it gives first. */
export function iconOf({ ref, yields, saves }: Building, helps?: YieldKind) {
  const src = buildingIcon(ref);
  const kind = helps ?? yields[0]?.of ?? saves[0];
  return src ? { src, color: kind && textIcon(pictureOf(kind))?.color } : undefined;
}

export const iconOfResource = (resource: Resource) => textIcon(pictureOfResource(resource) ?? "");
