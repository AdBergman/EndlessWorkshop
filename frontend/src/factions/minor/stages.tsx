import type { Joining, WinningOver } from "@/game/factionTypes";
import { theFactions } from "@/game/forWhom";
import { GameText } from "@/game/GameText";
import { Names } from "@/game/Names";
import { ThingLink } from "@/game/ThingLink";
import type { Ref } from "@/game/types";
import type { Row } from "../Rows";
import { BribeSkill } from "./BribeSkill";
import { Giver, PriceChanges, Who } from "./Givers";
import { isAmong } from "../words";
import { risingPrice } from "./words";
import styles from "./Givers.module.css";

interface StagesProps {
  joining: Joining;
  winningOver: WinningOver;
  /** All that a player can choose. */
  factions: Ref[];
  /** Those of one minor faction. Absent: it is about all of them. */
  quests?: Ref[];
}

export interface Stage {
  title: string;
  note?: string;
  rows: Row[];
}

/** What it takes to get a minor faction, one stage after the other. */
export function stagesOf({ joining, winningOver, factions, quests }: StagesProps): Stage[] {
  const { cannotBribe, cannotParley, rebuilding, freeBribe, bribeSkills, protectorateSlots } = winningOver;
  const [bribe, assimilation] = (["bribe", "assimilation"] as const).map((way) => joining.prices.find((price) => price.way === way));
  const onlyByForce = cannotBribe.filter((one) => isAmong(cannotParley, one));
  const notFor = (some: Ref[]) => {
    const others = some.filter((one) => !isAmong(onlyByForce, one));
    return others.length > 0 && ` Not for ${theFactions(others)}.`;
  };
  const without = factions.filter((one) => !isAmong(joining.populationFor, one));

  const pacify: Row[] = [
    {
      title: "By its quest",
      content: (
        <>
          {quests && quests.length > 0 && (
            <>
              <Names things={quests} />.{" "}
            </>
          )}
          <strong>Free, and pacifies all its Villages in the Territory.</strong> Parley with one of them to get it. If you attack one, the
          quest fails. If you bribe or destroy one there yourself, it ends.{notFor(cannotParley)}
        </>
      ),
    },
    {
      title: "By a bribe",
      content: (
        <>
          <strong>Pacifies one Village and gives you one of its units.</strong>{" "}
          {bribe ? `${risingPrice(bribe, "Village bribed before")}.` : "What it costs is not known."}
          {notFor(cannotBribe)}
          {bribe && (
            <PriceChanges changes={bribe.changedBy} factions={factions.filter((one) => !isAmong(cannotBribe, one))}>
              {freeBribe && (
                <li>
                  Free {freeBribe.onlyFor.length > 0 && `for ${theFactions(freeBribe.onlyFor)} `}where <ThingLink thing={freeBribe.where} /> has
                  reached the Village
                </li>
              )}
              {bribeSkills.map((skill) => (
                <BribeSkill key={skill.skill.key} {...skill} />
              ))}
            </PriceChanges>
          )}
        </>
      ),
    },
    {
      title: "By force",
      content: (
        <>
          <strong>Pacifies one Village:</strong> attack it, then rebuild it from a City. That is only possible in your own
          Territories. {rebuilding ? `It costs ${risingPrice(rebuilding)}.` : "What it costs is not known."}
          {onlyByForce.length > 0 && ` The only way for ${theFactions(onlyByForce)}: they can neither bribe nor parley.`}
          {rebuilding && <PriceChanges changes={rebuilding.changedBy} factions={factions} />}
        </>
      ),
    },
  ];
  const join: Row[] = [
    {
      title: "Assimilation",
      content: (
        <>
          <strong>{assimilation ? risingPrice(assimilation, "one before") : "What it costs is not known."}</strong>
          <br />
          You get its trait, its
          units, and its people: one for each pacified Village.
          {assimilation && <PriceChanges changes={assimilation.changedBy} factions={factions} />}
        </>
      ),
    },
    {
      title: "A free Protectorate Slot",
      content: (
        <>
          Each one takes a slot. You get them:
          <ul className={styles.slots}>
            {protectorateSlots.map(({ amount, by, fromTheStart, era, asks, onlyFor }, index) => (
              <li key={index}>
                <strong>{amount}</strong> {fromTheStart && (by ? "more from the start, " : "from the start")}
                {by && <Giver by={by} era={era} />}
                {asks && (
                  <>
                    : <GameText text={asks} />
                  </>
                )}
                <Who onlyFor={onlyFor} factions={factions} />
              </li>
            ))}
          </ul>
        </>
      ),
    },
  ];
  if (without.length > 0) {
    join.push({
      title: "Who cannot have its people",
      content: (
        <>
          They cannot live in the cities of {theFactions(without)}
          {joining.closedBy.length > 0 && (
            <>
              {" "}
              (<Names things={joining.closedBy} />)
            </>
          )}
          .
        </>
      ),
    });
  }
  return [
    { title: "First pacify its Villages", rows: pacify },
    { title: "Then make it your Protectorate", note: "in a Territory of yours", rows: join },
  ];
}
