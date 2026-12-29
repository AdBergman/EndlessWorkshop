import type { ReactNode } from "react";
import type { Player } from "@/game/buildings/forPlayer";
import { Helping } from "@/game/buildings/Helping";
import { Lines } from "@/game/buildings/Lines";
import { linesOf, neighbourLinesOf, ranks, rowLine, type RowLine } from "@/game/buildings/linesOf";
import type { CitiesAnswer } from "@/game/cityTypes";
import { GameText } from "@/game/GameText";
import { GiftName } from "@/game/GiftName";
import { pictureOf } from "@/game/helpsWith";
import styles from "@/game/technologies/Facts.module.css";
import { findBuilding, priceOf } from "@/game/technologies/openedBuildings";
import { Fact } from "@/game/technologies/Unlocks";
import type { Gift, Technology, Unlock } from "@/game/technologyTypes";
import type { EffectLine, YieldKind } from "@/game/types";

/** What a reader is short of, and what has to be known to say what gives some. */
export interface Question {
  kind: YieldKind;
  player: Player;
  /** Undefined while they are on the way, and when they could not be loaded. */
  cities?: CitiesAnswer;
}

interface Help extends RowLine {
  /** The part of the technology that does it. */
  of: EffectLine | Unlock | Gift;
}

/** What helps in a technology, the best first: a line of its own, or what it opens or hands over, with the lines that help. */
export function whatHelps({ effects, unlocks, gives }: Technology, question: Question): Help[] {
  const { kind } = question;
  return [
    ...unlocks.flatMap((unlock) => helpOfUnlock(unlock, question)),
    ...effects
      .map((line) => ({ of: line, ...rowLine(line, kind) }))
      .filter(isHelp)
      .map((help) => ({ ...help, content: <UnderNames>{help.content}</UnderNames> })),
    ...gives.flatMap((gift) =>
      gift.dust && kind === "dust"
        ? {
            of: gift,
            rank: ranks.gives,
            content: (
              <UnderNames>
                <Helping>
                  <GiftName gift={gift} />
                </Helping>
              </UnderNames>
            ),
          }
        : [],
    ),
  ].sort((a, b) => a.rank - b.rank);
}

/** A line of its own, where the names beside it have pictures. */
const UnderNames = ({ children }: { children: ReactNode }) => (
  <div className={styles.fact}>
    <div>{children}</div>
  </div>
);

const isHelp = ({ rank }: RowLine) => rank <= ranks.saves;

/** It gives nothing of it, but something costs less. */
export const isSaver = (help: Help[]) => help.length > 0 && help.every(({ rank }) => rank === ranks.saves);

function helpOfUnlock(unlock: Unlock, { kind, player, cities }: Question): Help[] {
  const { opens, thing, text = [] } = unlock;
  if (opens === "conversion") {
    // "Industry will be converted into Dust": what a City gets stands last.
    if (text.findLast((piece) => piece.icon)?.icon !== pictureOf(kind)) return [];
    const words = text.slice(text.findIndex((piece) => piece.icon));
    const content = (
      <Fact unlock={unlock}>
        <span className={styles.kind}>converter</span>
        <div>
          <Helping>
            <GameText text={words} />
          </Helping>
        </div>
      </Fact>
    );
    return [{ of: unlock, rank: ranks.gives, content }];
  }
  const { building, district } = findBuilding(thing?.key, cities);
  if (!building) return [];
  const lines = [...linesOf(building, player, kind), ...(district ? neighbourLinesOf(district, player, kind) : [])]
    .filter(isHelp)
    .sort((a, b) => a.rank - b.rank);
  if (lines.length === 0) return [];
  const content = (
    <Fact unlock={unlock}>
      <span className={styles.kind}>{priceOf(building)}</span>
      <Lines lines={lines} />
    </Fact>
  );
  return [{ of: unlock, rank: lines[0].rank, content }];
}
