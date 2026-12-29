import { useEffect } from "react";
import { Link } from "react-router-dom";
import { addressOf } from "@/app/addresses";
import { pages } from "@/app/pages";
import { useAddress, type AddressChanges } from "@/app/useAddress";
import { emblemOf } from "@/game/emblems";
import type { FactionsAnswer, MajorFactionLine } from "@/game/factionTypes";
import { GameText } from "@/game/GameText";
import { useExtraOrFailure } from "@/game/load";
import { useMyGame } from "@/game/myGame";
import { Waiting } from "@/game/Waiting";
import { Icon } from "@/parts/Icon";
import { TitleLine } from "@/parts/TitleLine";
import type { ViewProps } from "./views";
import { howHard, inShort } from "./words";
import styles from "./MajorOverview.module.css";

const path = "/factions";
const asTable: AddressChanges = { as: "table" };
export const asOverview: AddressChanges = { as: null, sort: null };

/** An order is one of the table, so an address with one means the table too. */
export const isTable = (params: URLSearchParams) => params.get("as") === "table" || params.has("sort");

/** Whom to play: one thing to press for each faction, by how hard it is. What they start with stands in the table and on their pages. */
export function MajorOverview({ tabs }: ViewProps) {
  const { addressWith } = useAddress();
  // Whoever sees this goes to one of them next.
  useEffect(() => void pages.faction(), []);
  const factions = useExtraOrFailure<FactionsAnswer>(path).answer?.major ?? [];
  const groups = Object.entries(Object.groupBy(factions.toSorted((a, b) => howHard(a) - howHard(b)), ({ difficulty }) => difficulty));
  return (
    <>
      <TitleLine title={factions.length > 0 ? `${factions.length} factions` : "Factions"} tabs={tabs}>
        <Link to={addressWith(asTable)} className={styles.asTable}>
          As a table
        </Link>
      </TitleLine>
      <div className={styles.groups}>
        {factions.length === 0 && <Waiting path={path} of="factions" />}
        {groups.map(([difficulty, those = []]) => (
          <section key={difficulty} className={styles.group}>
            <h2>{difficulty}</h2>
            <ul>
              {those.map((faction) => (
                <li key={faction.ref.key}>
                  <Faction {...faction} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}

function Faction({ ref, archetype, summary }: MajorFactionLine) {
  const [{ faction }] = useMyGame();
  const emblem = emblemOf(ref);
  return (
    <Link to={addressOf(ref)} className={styles.faction}>
      <strong>{ref.name}</strong>
      <small>
        {archetype}
        {faction?.key === ref.key && <b>Your faction</b>}
      </small>
      {/* At the end of the line, so that a name without one stands as the others do. */}
      {emblem && <Icon {...emblem} className={styles.emblem} />}
      <p>
        <GameText text={inShort(summary)} />
      </p>
    </Link>
  );
}
