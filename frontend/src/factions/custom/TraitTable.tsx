import { Fragment, useId, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { addressOf } from "@/app/addresses";
import { showPlace, usePlaceOfAddress } from "@/app/place";
import { changed, useAddress } from "@/app/useAddress";
import { useWhereFrom, type StepToThing } from "@/app/whereFrom";
import type { CustomFactionAnswer, TraitForSale } from "@/game/factionTypes";
import { FactionDot } from "@/game/FactionDot";
import { EffectLines } from "@/game/GameText";
import { LinkOnThisPage, type LinkTo } from "@/game/LinkOnThisPage";
import { Names } from "@/game/Names";
import { ThingLink } from "@/game/ThingLink";
import type { Ref } from "@/game/types";
import { allOf } from "@/game/words";
import type { Column } from "@/parts/DataTable";
import { GroupHeading } from "@/parts/GroupHeading";
import { nextSort, sorted, sortingFrom } from "@/parts/sorted";
import tables from "../table.module.css";
import { WhatItDoes } from "../Traits";
import { isAmong, isTechnologyFromTheStart } from "../words";
import { taking, whyNotWithYours, type OwnFaction } from "./ownFaction";
import { affinitiesInWords, pointsInWords, the, withTheFactions } from "./words";
import styles from "./TraitTable.module.css";

type Group = CustomFactionAnswer["groups"][number];

/** A cheap trait is easier to take than a dear one. */
const byPoints: Column<TraitForSale> = {
  id: "points",
  title: "Points",
  numeric: true,
  lowestFirst: true,
  sortValue: ({ points }) => points,
  cell: ({ points }) => pointsInWords(points),
};

interface TraitTableProps {
  answer: CustomFactionAnswer;
  found: TraitForSale[];
  own: OwnFaction;
  /** The trait of the address. */
  openKey: string | null;
}

/** All traits in the groups of the game, or in one list by their points. */
export function TraitTable({ answer, found, own, openKey }: TraitTableProps) {
  const { params, adjust } = useAddress();
  const sorting = sortingFrom(params.get("sort"));
  const isSorted = sorting?.column === byPoints.id;
  const onTake = (choice: TraitForSale) =>
    adjust({ take: taking(own.traits.includes(choice) ? own.traits.filter((one) => one !== choice) : [...own.traits, choice]) });
  const rowsOf = (traits: TraitForSale[]) =>
    traits.map((one) => (
      <Row
        key={one.trait.ref.key}
        choice={one}
        answer={answer}
        own={own}
        onTake={() => onTake(one)}
        isOpen={one.trait.ref.key === openKey}
        isAlone={isSorted}
      />
    ));
  return (
    <>
      {openKey && <RowOfAddress row={openKey} />}
      <table className={`${tables.table} ${styles.table}`} aria-label="Traits for a custom faction">
        <thead>
          <tr>
            <th scope="col">Take</th>
            <th scope="col">Trait</th>
            <th scope="col">What it does</th>
            <th scope="col">Begins with it today</th>
            <th scope="col">Limits</th>
            <th scope="col" aria-sort={isSorted ? (sorting.down ? "descending" : "ascending") : undefined}>
              {/* The third press brings the groups back. */}
              <button onClick={() => adjust({ sort: isSorted && sorting.down ? null : nextSort(byPoints, sorting) })}>
                {byPoints.title} <span aria-hidden="true">{isSorted && sorting.down ? "↓" : "↑"}</span>
              </button>
            </th>
          </tr>
        </thead>
        {isSorted ? (
          <tbody>{rowsOf(sorted(found, [byPoints], sorting))}</tbody>
        ) : (
          answer.groups.map((group) => {
            const traits = group.traits.filter((one) => found.includes(one));
            return (
              traits.length > 0 && (
                <tbody key={group.title}>
                  <tr className={styles.group}>
                    <th scope="rowgroup" colSpan={6}>
                      <GroupHeading title={<TitleOf group={group} />} amount={traits.length} note={noteOf(group)} />
                    </th>
                  </tr>
                  {rowsOf(traits)}
                </tbody>
              )
            );
          })
        )}
      </table>
    </>
  );
}

/** Leads to the row of a trait, and keeps what a player has put together. */
export function LinkToRow({ traits, openKey, children }: { traits: Ref[]; openKey: string | null; children: ReactNode }) {
  const { params } = useAddress();
  const [affinity, take] = [params.get("affinity"), params.get("take")];
  const linkTo: LinkTo = (thing, words) =>
    isAmong(traits, thing) ? (
      // The page itself goes to another row. Only the one that is there already needs a push.
      <Link
        to={changed("/factions?view=custom", { open: thing.key, affinity, take })}
        onClick={() => thing.key === openKey && showPlace(thing.key)}
      >
        {words}
      </Link>
    ) : undefined;
  return <LinkOnThisPage value={linkTo}>{children}</LinkOnThisPage>;
}

const TitleOf = ({ group: { title, faction } }: { group: Group }) =>
  faction ? (
    <>
      <FactionDot faction={faction} /> {faction.name}
    </>
  ) : (
    title
  );

function noteOf({ faction, traits }: Group): string | undefined {
  if (traits.every(({ trait }) => isTechnologyFromTheStart(trait))) return "you start with it; without the trait you research it";
  if (!faction) return hasNoFaction(traits) ? "no faction of the game begins with one" : undefined;
  const bound = traits.filter(({ onlyWith }) => onlyWith.length > 0);
  return bound.length > 0 ? `${bound.length} only for ${withTheFactions(bound[0].onlyWith)}, the others for any affinity` : "for any affinity";
}
const hasNoFaction = (traits: TraitForSale[]) => traits.every(({ factions }) => factions.length === 0);

interface RowProps {
  choice: TraitForSale;
  answer: CustomFactionAnswer;
  own: OwnFaction;
  onTake: () => void;
  isOpen: boolean;
  /** No heading above says its group, and what is so for all of it. */
  isAlone: boolean;
}

function Row({ choice, answer: { groups, affinities }, own, onTake, isOpen, isAlone }: RowProps) {
  const { trait, factions, notWith, closes, onlySaid, technology } = choice;
  const from = useWhereFrom();
  const whyId = useId();
  const { ref } = trait;
  const group = groups.find(({ traits }) => traits.includes(choice))!;
  const isTaken = own.traits.includes(choice);
  const why = whyNotWithYours(choice, own);
  const isLocked = !isTaken && why.length > 0;
  // What the reason says already is not said again.
  const limits = affinitiesInWords(choice, affinities.map(({ faction }) => faction)).filter((words) => !why.some((one) => one.startsWith(words)));
  const notWithOthers = notWith.filter((other) => !isAmong(own.traits.map((one) => one.trait.ref), other));
  return (
    <tr className={isOpen ? styles.open : undefined} aria-current={isOpen || undefined}>
      <td className={styles.take}>
        {/* The label is what a finger can hit. A locked box is not disabled: the keyboard still finds it, and a screen reader says why. */}
        <label>
          <input
            type="checkbox"
            aria-label={`Take ${ref.name}`}
            aria-disabled={isLocked || undefined}
            aria-describedby={why.length > 0 ? whyId : undefined}
            checked={isTaken}
            onChange={() => !isLocked && onTake()}
          />
        </label>
      </td>
      <th scope="row" id={ref.key} tabIndex={-1}>
        <strong>
          <Link to={addressOf(ref)} state={{ thing: ref, from } satisfies StepToThing}>
            {ref.name}
          </Link>
        </strong>
        {isAlone && (
          <small>
            <TitleOf group={group} />
          </small>
        )}
      </th>
      <td className={styles.does}>
        <WhatItDoes trait={trait} />
        {technology && technology.unlocks.length > 0 && (
          <p>
            Unlocks <Names things={technology.unlocks} />
          </p>
        )}
        {technology && <EffectLines effects={technology.effects} />}
        {onlySaid.map(({ words, closedFor }) => (
          <p key={words}>
            The game adds “{words}”, but in the file only the affinity of {withTheFactions(closedFor)} closes it. With another affinity: Not known.
          </p>
        ))}
        {closes.length > 0 && (
          <p className={styles.closes}>
            Closes for the whole game:{" "}
            {closes.map(({ thing, onlyFor }, index) => (
              <Fragment key={thing.key}>
                {index > 0 && ", "}
                <ThingLink thing={thing} />
                {onlyFor.length > 0 && ` (only ${allOf(onlyFor.map(the))} have it)`}
              </Fragment>
            ))}
          </p>
        )}
      </td>
      <td data-label="Begins with it today" className={styles.factions}>
        {factions.map((faction) => (
          <p key={faction.key}>
            <FactionDot faction={faction} /> <ThingLink thing={faction} />
          </p>
        ))}
        {factions.length === 0 && (isAlone || !hasNoFaction(group.traits)) && <p className="muted">No faction</p>}
      </td>
      <td className={styles.limits}>
        {why.length > 0 && (
          <p id={whyId} className={styles.why}>
            {why.join(". ")}
          </p>
        )}
        {limits.map((words) => (
          <p key={words}>{words}</p>
        ))}
        {notWithOthers.length > 0 && (
          <p>
            Not with <Names things={notWithOthers} />
          </p>
        )}
      </td>
      <td className={styles.points}>
        {byPoints.cell(choice)}
        <span className={styles.unit}> points</span>
      </td>
    </tr>
  );
}

/** Brings the row of the address into view, once it is there. */
function RowOfAddress({ row }: { row: string }) {
  usePlaceOfAddress(true, row);
  return null;
}
