import { Link } from "react-router-dom";
import { addressOf } from "@/app/addresses";
import { showPlace, usePlaceOfAddress } from "@/app/place";
import type { TreatiesAnswer, Treaty } from "@/game/factionTypes";
import { EffectLines, GameText } from "@/game/GameText";
import { LinkOnThisPage, type LinkTo } from "@/game/LinkOnThisPage";
import { GroupHeading } from "@/parts/GroupHeading";
import tables from "../table.module.css";
import { canBeDeclaredTo, groupsOf, whyNever } from "./treatyList";
import { TreatyNeeds } from "./TreatyNeeds";
import { TreatyPrices } from "./TreatyPrices";
import { alsoIn, endsInWords, howLong, opinionsInWords, sharedStart, tributeInWords, withoutStart } from "./words";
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
          return (
            <tbody key={group.title}>
              <tr className={styles.group}>
                <th scope="rowgroup" colSpan={4}>
                  <GroupHeading title={group.title} amount={rows.length} note={group.shared.join(", ")} />
                </th>
              </tr>
              {rows.map((treaty) => {
                const { ref, text, effects, opinions, tribute, ends, notCertain, signedByBoth } = treaty;
                const closed = whyNever(treaty, faction);
                const isForOthers = closed.length > 0 && !!faction && canBeDeclaredTo(treaty, faction);
                const about = [howLong(treaty), isMixed && (signedByBoth ? "Both sides sign" : "You decide alone"), alsoIn(treaty)].filter(Boolean);
                return (
                  <tr
                    key={ref.key}
                    className={[closed.length > 0 && !isForOthers && styles.closed, ref.key === openKey && styles.open].filter(Boolean).join(" ") || undefined}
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
                      {[...(tribute ? [tributeInWords(tribute)] : []), ...opinionsInWords(opinions), ...notCertain].map((words) => (
                        <small key={words}>{words}</small>
                      ))}
                      {ends.map((other) => (
                        <small key={other.key}>
                          <GameText text={endsInWords(other)} />
                        </small>
                      ))}
                    </td>
                    <td data-label="Needs" className={styles.needs}>
                      <TreatyNeeds treaty={treaty} closed={closed} isForOthers={isForOthers} />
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
