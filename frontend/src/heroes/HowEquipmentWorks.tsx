import type { EquipmentAnswer } from "@/game/equipmentTypes";
import { GameText } from "@/game/GameText";
import type { Text } from "@/game/types";
import { Part } from "@/parts/HowItWorks";

/** What is the same for all items, said once. */
export function HowEquipmentWorks({ rules: { wearing, selling } }: Pick<EquipmentAnswer, "rules">) {
  return (
    <>
      <Part title="Wearing it">
        <p>
          A Hero wears one weapon, one armor and one accessory, and carries one consumable, which is lost when used. A new item takes the
          place of the one worn.
        </p>
        <GameSays texts={wearing} />
      </Part>
      <Part title="Selling it">
        <GameSays texts={selling} />
        <p>The prices here are before the bonuses of your empire.</p>
      </Part>
      <Part title="Finding it">
        <p>A Curiosity, a Fortress or a battle gives one of many items. The game's data does not say how likely each is.</p>
      </Part>
      <Part title="Comparing two">
        <p>
          Search for both with a comma: <b>katana, spine</b> shows them under each other.
        </p>
      </Part>
    </>
  );
}

const GameSays = ({ texts }: { texts: Text[] }) =>
  texts.map((text, index) => (
    <p key={index}>
      <GameText text={text} />
    </p>
  ));
