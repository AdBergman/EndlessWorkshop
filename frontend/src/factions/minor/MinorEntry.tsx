import { titleId } from "@/app/place";
import { emblemOf } from "@/game/emblems";
import type { FactionsAnswer, MinorFactionAnswer, MinorFactionLine } from "@/game/factionTypes";
import { GameText } from "@/game/GameText";
import { NotKnown } from "@/game/NotKnown";
import { Icon } from "@/parts/Icon";
import { FactionEntry } from "../FactionEntry";
import entry from "../FactionEntry.module.css";
import texts from "../FactionTexts.module.css";
import type { Part } from "../parts";
import { Rows } from "../Rows";
import { Units } from "../Units";
import { stagesOf } from "./stages";
import { WhatYouGet } from "./WhatYouGet";
import styles from "./MinorEntry.module.css";

interface MinorEntryProps {
  line: MinorFactionLine;
  /** What it shares with the others. */
  answer: FactionsAnswer;
  path: string;
}

/** The page of a faction that players meet in villages. */
export function MinorEntry({ line, answer, path }: MinorEntryProps) {
  const { minor, tempers } = answer;
  const temper = tempers.find(({ ref }) => ref.key === line.temper.key);
  const emblem = emblemOf(line.ref);
  return (
    <FactionEntry<MinorFactionAnswer>
      line={line}
      path={path}
      groups={tempers.map(({ ref: { key, name } }) => ({
        title: name,
        factions: minor.filter(({ temper }) => temper.key === key).map(({ ref }) => ref),
      }))}
      head={
        <>
          <header className={entry.head}>
            {emblem && <Icon {...emblem} />}
            <div>
              <h1 id={titleId} tabIndex={-1}>
                {line.ref.name}
              </h1>
              <p>A minor faction{temper && `, ${temper.ref.name.toLowerCase()}`}</p>
            </div>
          </header>
          {temper && (
            <p className={entry.summary}>
              {temper.says.map((line, index) => (
                <span key={index}>
                  <GameText text={line} />{" "}
                </span>
              ))}
            </p>
          )}
          {temper?.attacksFirst && (
            <p>
              Whether a City beside them is safe: <NotKnown />
            </p>
          )}
        </>
      }
      partsOf={(faction) => partsOf(faction, answer)}
    />
  );
}

function partsOf(faction: MinorFactionAnswer, answer: FactionsAnswer): Part[] {
  const { major, minor, winningOver, sameForAll } = answer;
  const { joining, quests, introduction, units } = faction;
  const stages = stagesOf({ joining, quests, winningOver, factions: major.map(({ ref }) => ref) });
  const parts: (Part | false)[] = [
    { id: "gets", title: "What you get", content: <WhatYouGet faction={faction} answer={answer} /> },
    units.length > 0 && {
      id: "units",
      title: "Its units",
      count: units.length,
      more: { to: `/units?faction=${encodeURIComponent(faction.ref.key)}`, words: "All numbers, abilities and prices" },
      // No gauge opens them, and nobody begins with one.
      content: <Units units={units} faction={{ startsWith: [], gauges: [] }} />,
    },
    {
      id: "takes",
      title: "What it takes",
      content: (
        <>
          {sameForAll.joining && <p>Prices are the same for all {minor.length} minor factions.</p>}
          {stages.map(({ title, note, rows }) => (
            <section key={title} className={styles.stage}>
              <h3>
                {title} {note}
              </h3>
              <Rows rows={rows} />
            </section>
          ))}
        </>
      ),
    },
    {
      id: "lore",
      title: "Lore",
      content: (
        <div className={texts.lore}>
          <p>
            <GameText text={introduction} />
          </p>
        </div>
      ),
    },
  ];
  return parts.filter((part) => part !== false);
}
