import { buildingIcon } from "@/game/buildingIcons";
import { textIcon, unitClassIcon } from "@/game/icons";
import type { Unlock } from "@/game/technologyTypes";
import type { UnitsAnswer } from "@/game/unitTypes";

/** What the game shows for the orders that technologies open. */
const orders: Record<string, string> = {
  ActionTypeBuildDam: "common/UI_Common_Dam",
  ActionTypeBuyoutWithInfluence: "technologies/UI_Technology_UnlockCategory_Buyout",
  ActionTypeClearMountain: "technologies/UI_Technology_UnlockCategory_TerraformationActions",
  ActionTypeCutForest: "other/UI_ArmyActionTypeCutForest",
  ActionTypeHireTormentedHunter: "common/UI_Common_Tormented",
  ActionTypePlantForest: "other/UI_ArmyActionTypePlantForest",
  ActionTypeStripTile: "other/UI_ArmyActionTypeStripTile",
  ConstructibleAction_TerraformationDeplete: "technologies/UI_Technology_UnlockCategory_TerraformationActions",
  ConstructibleAction_TerraformationEnrich: "technologies/UI_Technology_UnlockCategory_TerraformationActions",
  ConstructibleAction_TerraformationNurture: "technologies/UI_Technology_UnlockCategory_TerraformationActions",
};

export const allOrderIcons = Object.values(orders).map((file) => `/svg/${file}.svg`);

/** A unit has that of its class, and a converter that of what it makes. Undefined where the game has none, and while the units are on the way. */
export function unlockIcon({ thing, text }: Unlock, units?: UnitsAnswer): { src: string; color?: string } | undefined {
  if (!thing) return textIcon(text?.findLast((piece) => piece.icon)?.icon ?? "");
  const order = orders[thing.key];
  const src = order
    ? `/svg/${order}.svg`
    : (buildingIcon(thing) ?? unitClassIcon(units?.units.find(({ ref }) => ref.key === thing.key)?.unitClass.key ?? ""));
  return src ? { src } : undefined;
}
