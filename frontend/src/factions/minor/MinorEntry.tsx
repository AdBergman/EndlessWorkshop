import type { FactionsAnswer, MinorFactionAnswer, MinorFactionLine } from "@/game/factionTypes";
import { GameText } from "@/game/GameText";
import { NotKnown } from "@/game/NotKnown";
import { FactionEntry } from "../FactionEntry";
import entry from "../FactionEntry.module.css";
import texts from "../FactionTexts.module.css";
import type { Part } from "../parts";
import { titleId } from "../place";
import { Rows } from "../Rows";
import { waysFrom } from "../views";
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
  return (
    <FactionEntry<MinorFactionAnswer>
      line={line}
      path={path}
      navigation={{
        ways: waysFrom.minor,
        groups: tempers.map(({ ref: { key, name }, attacksFirst }) => ({
          title: <span className={attacksFirst ? styles.hostile : undefined}>{name}</span>,
          factions: minor.filter(({ temper }) => temper.key === key).map(({ ref }) => ref),
        })),
      }}
      head={() => (
        <>
          <header className={entry.head}>
            <div>
              <p className="kicker">Minor faction</p>
              <h1 id={titleId} tabIndex={-1}>
                {line.ref.name}
              </h1>
            </div>
          </header>
          {temper && (
            <div className={styles.temper}>
              <p>
                <strong className={temper.attacksFirst ? styles.hostile : undefined}>{temper.ref.name}.</strong>{" "}
                {temper.says.map((line, index) => (
                  <span key={index}>
                    <GameText text={line} />{" "}
                  </span>
                ))}
              </p>
              {temper.attacksFirst && (
                <small>
                  Whether a City beside them is safe: <NotKnown />
                </small>
              )}
            </div>
          )}
        </>
      )}
      partsOf={(faction) => partsOf(faction, answer)}
    />
  );
}

function partsOf(faction: MinorFactionAnswer, { major, minor, winningOver, sameForAll }: FactionsAnswer): Part[] {
  const { joining, quests, introduction } = faction;
  const stages = stagesOf({ joining, quests, winningOver, factions: major.map(({ ref }) => ref) });
  return [
    {
      id: "gets",
      title: "What you get",
      content: <WhatYouGet faction={faction} factions={major.length} isPartnerLikeAll={!!sameForAll.asPartner} />,
    },
    {
      id: "takes",
      title: "What it takes",
      content: (
        <>
          {stages.map(({ title, note, rows }) => (
            <section key={title} className={styles.stage}>
              <h3>
                {title} {note && <span className="muted">{note}</span>}
              </h3>
              <Rows rows={rows} />
            </section>
          ))}
          {sameForAll.joining && <small>Prices are the same for all {minor.length} minor factions.</small>}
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
}
