import type { FactionAction } from "@/game/factionTypes";
import { GameText } from "@/game/GameText";
import { actionPrice, actionWait } from "@/game/words";
import { Rows } from "./Rows";
import { actionNumber } from "./words";

/** Actions that no step of a gauge opens, and whose price does not hang on a stance. */
export const Actions = ({ actions }: { actions: FactionAction[] }) => (
  <Rows rows={actions.map((action) => ({ title: action.ref.name, content: <WhatItCosts action={action} /> }))} />
);

/** What an action does and what is paid each time. */
export const WhatItCosts = ({ action }: { action: FactionAction }) => (
  <>
    <ActionText action={action} />
    <p>
      Each time <strong>{actionPrice(action).replace("Free", "free")}</strong>
      {action.cooldown && `, ${actionWait(action)}`}
    </p>
  </>
);

interface ActionTextProps {
  action: FactionAction;
  /** What a reader has chosen so many of. */
  counted?: string;
  count?: number;
}

/** The game's text, and the numbers that it leaves out. */
export const ActionText = ({ action: { text, numbers }, counted, count }: ActionTextProps) => (
  <>
    <p>
      <GameText text={text} />
    </p>
    {numbers.length > 0 && <p>{numbers.map((number) => actionNumber(number, counted, count)).join(", ")}</p>}
  </>
);
