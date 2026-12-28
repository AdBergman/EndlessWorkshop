import { Link } from "react-router-dom";
import { addressOf } from "@/app/addresses";
import type { TreatiesAnswer, Treaty } from "@/game/factionTypes";
import { EffectLines, GameText } from "@/game/GameText";
import { LinkOnThisPage, type LinkTo } from "@/game/LinkOnThisPage";
import { ThingLink } from "@/game/ThingLink";
import { GroupHeading } from "@/parts/GroupHeading";
import { showPlace, usePlaceOfAddress } from "../place";
import tables from "../table.module.css";
import { groupsOf, whyNever } from "./treatyList";
import { TreatyNeeds } from "./TreatyNeeds";
import { TreatyPrices } from "./TreatyPrices";
import { howLong, sharedStart, withoutStart } from "./words";
import styles from "./TreatyTable.module.css";

interface TreatyTableProps {
  answer: TreatiesAnswer;
  found: Treaty[];
  /** What stands above the table and changes every price. */
  sharedChanges: string[];
  /** The one of the reader. */
  faction?: { key: string };
  /** The treaty of the address. */
  openKey: string | null;
}

/** All treaties, by when one can use them and who decides. What a whole group shares stands in its heading. */
export function TreatyTable({ answer, found, sharedChanges, faction, openKey }: TreatyTableProps) {
  const linkTo: LinkTo = (thing, words) =>
    thing.kind === "treaty" ? (
      // The page itself goes to another row. Only the one that is there already needs a push.
      <Link to={addressOf(thing) ?? ""} onClick={() => thing.key === openKey && showPlace(thing.key)}>
        {words}
      </Link>
    ) : undefined;
  return (
    <LinkOnThisPage value={linkTo}>
      {openKey && <RowOfAddress row={openKey} />}
      <table className={`${tables.table} ${styles.table}`} aria-label="Treaties">
        <thead>
          <tr>
            <th scope="col">Treaty</th>
            <th scope="col">What it does</th>
            <th scope="col">What it needs first</th>
            <th scope="col">Price</th>
          </tr>
        </thead>
        {groupsOf(answer.treaties).map((group) => {
          const rows = group.treaties.filter((treaty) => found.includes(treaty));
          if (rows.length === 0) return null;
          const start = sharedStart(group.treaties.flatMap(({ text }) => (text ? [text] : [])));
          const isMixed = new Set(group.treaties.map(({ signedByBoth }) => signedByBoth)).size > 1;
          const shared = [
            group.isFreeToPropose && "all free to propose",
            group.isForever && "none can be cancelled",
            group.truce && `each brings a truce of ${group.truce} turns`,
          ].filter(Boolean);
          return (
            <tbody key={group.title}>
              <tr className={styles.group}>
                <th scope="rowgroup" colSpan={4}>
                  <GroupHeading title={group.title} amount={rows.length} note={shared.join(", ")} />
                </th>
              </tr>
              {rows.map((treaty) => {
                const { ref, text, effects, ends, notCertain, signedByBoth } = treaty;
                const closed = whyNever(treaty, faction);
                const about = [howLong(treaty), isMixed && (signedByBoth ? "Both sides sign" : "You decide alone")].filter(Boolean);
                return (
                  <tr
                    key={ref.key}
                    className={[closed.length > 0 && styles.closed, ref.key === openKey && styles.open].filter(Boolean).join(" ") || undefined}
                    aria-current={ref.key === openKey || undefined}
                  >
                    <th scope="row" id={ref.key} tabIndex={-1}>
                      <strong>{ref.name}</strong>
                      <small>{about.join(" · ")}</small>
                    </th>
                    <td data-label="">
                      {text && <GameText text={withoutStart(text, start)} />}
                      {effects.length > 0 && (
                        <div className={styles.effects}>
                          <EffectLines effects={effects} />
                        </div>
                      )}
                      {notCertain.map((words) => (
                        <small key={words}>{words}</small>
                      ))}
                      {ends.map((other) => (
                        <small key={other.key}>
                          Proposing it ends your <ThingLink thing={other} /> with them
                        </small>
                      ))}
                    </td>
                    <td data-label="Needs" className={styles.needs}>
                      <TreatyNeeds treaty={treaty} closed={closed} />
                    </td>
                    <td data-label="">
                      <TreatyPrices treaty={treaty} group={group} answer={answer} sharedChanges={sharedChanges} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          );
        })}
      </table>
    </LinkOnThisPage>
  );
}

/** Brings the row of the address into view, once it is there. */
function RowOfAddress({ row }: { row: string }) {
  usePlaceOfAddress(true, row);
  return null;
}
