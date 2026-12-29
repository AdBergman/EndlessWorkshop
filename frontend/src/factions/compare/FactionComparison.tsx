import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { addressOf } from "@/app/addresses";
import { useAddress } from "@/app/useAddress";
import { AboutAmounts } from "@/game/AboutAmounts";
import { emblemOf } from "@/game/emblems";
import type { FactionsAnswer, MajorFactionAnswer, MajorFactionLine, TreatiesAnswer } from "@/game/factionTypes";
import { GameText } from "@/game/GameText";
import { LinkOnThisPage } from "@/game/LinkOnThisPage";
import { useExtra, useExtraOrFailure } from "@/game/load";
import type { UnitsAnswer } from "@/game/unitTypes";
import { Waiting } from "@/game/Waiting";
import { Icon } from "@/parts/Icon";
import { Choice } from "@/parts/Toolbar";
import { linksOf } from "../linksOf";
import { comparedIn, inAddress, mostCompared } from "./address";
import { groupsFor, type ComparedGroup, type ComparedRow } from "./rows";
import styles from "./FactionComparison.module.css";

const pathOf = (faction: MajorFactionLine | undefined) => faction && `/factions/${encodeURIComponent(faction.ref.key)}`;

/** Factions beside each other, as large as the window. It is open when the address names them, so it can be shared and Back closes it. */
export function FactionComparison() {
  const { params, go, adjust } = useAddress();
  const all = useExtraOrFailure<FactionsAnswer>("/factions").answer?.major ?? [];
  const compared = comparedIn(params, all);
  const change = (some: MajorFactionLine[]) => adjust({ compare: inAddress(some) });
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);
  const left = all.filter((one) => !compared.includes(one));
  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      style={{ "--many": compared.length } as CSSProperties}
      aria-label="Compare factions"
      onClose={() => go({ compare: null, explain: null })}
    >
      <div className={styles.head}>
        <h2>Compare</h2>
        <div className={styles.names}>
          {compared.map((faction) => (
            <button
              key={faction.ref.key}
              aria-label={`Remove ${faction.ref.name} from comparison`}
              onClick={() => change(compared.filter((other) => other !== faction))}
            >
              {faction.ref.name} <span className="muted">×</span>
            </button>
          ))}
        </div>
        {compared.length < mostCompared && (
          <Choice
            label="Add a faction"
            all={compared.length === 0 ? "Choose a faction" : "Add another faction"}
            options={left.map(({ ref: { key, name } }) => ({ value: key, name }))}
            value=""
            onChange={(key) => change([...compared, ...left.filter(({ ref }) => ref.key === key)])}
          />
        )}
        <button className={styles.close} aria-label="Close" onClick={() => dialog.current?.close()}>
          ✕
        </button>
      </div>
      <div className={styles.content}>{compared.length > 0 && <SideBySide compared={compared} />}</div>
    </dialog>
  );
}

function SideBySide({ compared }: { compared: MajorFactionLine[] }) {
  const [one, two, three] = compared.map(pathOf);
  // Three at most, so there are always three questions, and an empty one asks nothing.
  const answers = [
    useExtraOrFailure<MajorFactionAnswer>(one).answer,
    useExtraOrFailure<MajorFactionAnswer>(two).answer,
    useExtraOrFailure<MajorFactionAnswer>(three).answer,
  ].slice(0, compared.length);
  const units = useExtraOrFailure<UnitsAnswer>("/units").answer;
  const treaties = useExtra<TreatiesAnswer>("/treaties");
  const there = answers.filter((answer) => answer !== undefined);
  const groups = there.length === compared.length ? groupsFor(there, { units, treaties }) : [];
  return (
    <>
      <table className={styles.table}>
        <thead>
          <tr>
            <td />
            {compared.map((faction) => (
              <th key={faction.ref.key} scope="col">
                <WhoTheyAre faction={faction} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">How they play</th>
            {compared.map(({ ref, summary }) => (
              <td key={ref.key} data-of={ref.name}>
                <GameText text={summary} />
              </td>
            ))}
          </tr>
          {groups.length === 0 && (
            <tr>
              <th scope="row" />
              {compared.map((faction) => (
                <td key={faction.ref.key}>
                  <Waiting path={pathOf(faction)!} of={faction.ref.name} />
                </td>
              ))}
            </tr>
          )}
        </tbody>
        {groups.map((group) => (
          <Group key={group.title ?? ""} group={group} factions={there} />
        ))}
      </table>
      <AboutAmounts things={there.flatMap(({ traits }) => traits)} />
    </>
  );
}

function WhoTheyAre({ faction: { ref, archetype, difficulty, variantOf } }: { faction: MajorFactionLine }) {
  const emblem = emblemOf(ref);
  return (
    <div className={styles.who}>
      {emblem && <Icon {...emblem} />}
      <div>
        <h3>
          <Link to={addressOf(ref) ?? ""}>{ref.name}</Link>
        </h3>
        <p>
          {archetype}, difficulty {difficulty}
          {variantOf && `, a version of the ${variantOf.name}`}
        </p>
      </div>
    </div>
  );
}

function Group({ group: { title, rows }, factions }: { group: ComparedGroup; factions: MajorFactionAnswer[] }) {
  return (
    <tbody>
      {title && (
        <tr className={styles.group}>
          <th scope="rowgroup" colSpan={factions.length + 1}>
            {title}
          </th>
        </tr>
      )}
      {rows.map((row) => (
        <Row key={row.title} row={row} factions={factions} />
      ))}
    </tbody>
  );
}

/** What is the same for all stands once and muted, as a number on Units that did not change. */
function Row({ row: { title, note, cells, shared }, factions }: { row: ComparedRow; factions: MajorFactionAnswer[] }) {
  const isAlike = cells.every((cell) => !cell);
  const both = factions.length === 2 ? "Both" : "All";
  const head = (
    <th scope="row" rowSpan={shared && !isAlike ? 2 : undefined}>
      {title}
      {note && <small>{note}</small>}
    </th>
  );
  const inside = (index: number, content: ReactNode) => (
    <LinkOnThisPage value={linksOf(factions[index], addressOf(factions[index].ref))}>{content}</LinkOnThisPage>
  );
  return (
    <>
      {!isAlike && (
        <tr>
          {head}
          {cells.map((cell, index) => (
            <td key={index} data-of={factions[index].ref.name}>
              {cell ? inside(index, cell) : <span className="muted">{shared ? "Nothing else" : "None"}</span>}
            </td>
          ))}
        </tr>
      )}
      {shared && (
        <tr className={styles.shared}>
          {isAlike && head}
          <td colSpan={factions.length} data-of={both}>
            <span className={styles.both}>{both}:</span> {inside(0, shared)}
          </td>
        </tr>
      )}
    </>
  );
}
