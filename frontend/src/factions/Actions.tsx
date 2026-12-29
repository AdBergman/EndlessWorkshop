import type { FactionAction, MajorFactionAnswer } from "@/game/factionTypes";
import { GameText } from "@/game/GameText";
import { Names } from "@/game/Names";
import { ThingLink } from "@/game/ThingLink";
import { actionPrice, actionWait } from "@/game/words";
import { Rows } from "./Rows";
import { actionNumber } from "./words";

interface ActionsProps {
  /** Those that no step of a gauge opens, and whose price does not hang on a stance. */
  actions: FactionAction[];
  others: MajorFactionAnswer["otherPowers"];
}

/** The powers that have no place of their own on the page. */
export const Actions = ({ actions, others }: ActionsProps) => (
  <Rows
    rows={[
      ...actions.map((action) => ({ title: action.ref.name, content: <WhatItCosts action={action} /> })),
      ...others.map(({ ref, text, from }) => ({
        title: <ThingLink thing={ref} />,
        content: (
          <>
            {text && (
              <p>
                <GameText text={text} />
              </p>
            )}
            {from.length > 0 && (
              <p>
                From <Names things={from} />
              </p>
            )}
          </>
        ),
      })),
    ]}
  />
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
