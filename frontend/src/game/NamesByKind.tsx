import { Fragment, useState } from "react";
import type { Owner } from "./codexTypes";
import { allOfKind, aThingOf } from "./kinds";
import styles from "./NamesByKind.module.css";
import { ThingLink } from "./ThingLink";
import type { Kind, Ref } from "./types";
import { anyOf } from "./words";

export interface NamedThing {
  ref: Owner;
  /** What has to be so. */
  note?: string;
}

interface NamesByKindProps {
  things: NamedThing[];
  /** So many of a kind stand there, and the rest comes with a press. */
  most?: number;
  /** The name of what they have or bring. One that is called the same is said by its kind. */
  of?: string;
}

/** Things that are called the same, such as a unit of two factions. They stand once, and the link leads to the first. */
interface OneName {
  ref: Ref;
  keys: Set<string>;
  notes: Set<string>;
  /** By their names. The name is empty for a thing that is no faction's own. */
  factions: Map<string, Ref | undefined>;
}

/** Names as links, one line for each kind. */
export function NamesByKind({ things, most = 6, of }: NamesByKindProps) {
  return (
    <dl className={styles.kinds}>
      {byKind(things).map(([kind, names]) => {
        const isSame = names.length === 1 && names[0].ref.name === of;
        return (
          <div key={kind}>
            <dt className={isSame ? "heard" : undefined}>{allOfKind(kind)}</dt>
            <dd className={isSame ? styles.same : undefined}>
              {isSame ? (
                <>
                  <OneThing {...names[0]}>{aThingOf(kind)}</OneThing>
                  <Whose {...names[0]} />
                </>
              ) : (
                <InOneLine names={names} most={most} />
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

/** The first names in one line, whatever their kind, and the others by kind in a fold. For a list that would be longer than what it belongs to. */
export function FirstNames({ things, most }: Pick<NamesByKindProps, "things" | "most">) {
  const names = byName(things);
  // A fold for a single name would take more room than the name.
  if (names.length <= inFirstLine + 1) return <NamesByKind things={things} most={most} />;
  const first = names.slice(0, inFirstLine);
  const others = things.filter(({ ref }) => !first.some(({ keys }) => keys.has(ref.key)));
  return (
    <>
      <p>
        <InOneLine names={first} most={inFirstLine} />
      </p>
      <details className={styles.others}>
        <summary>{others.length} more</summary>
        <NamesByKind things={others} most={most} />
      </details>
    </>
  );
}

const inFirstLine = 3;

/** Names as links with "and" before the last. */
export const NamesInLine = ({ things, most = 6 }: Omit<NamesByKindProps, "of">) => <InOneLine names={byName(things)} most={most} />;

function byKind(things: NamedThing[]): [Kind, OneName[]][] {
  const names = byName(things);
  const kinds = new Set(names.map(({ ref }) => ref.kind));
  return [...kinds].map((kind) => [kind, names.filter(({ ref }) => ref.kind === kind)]);
}

function byName(things: NamedThing[]): OneName[] {
  const names = new Map<string, OneName>();
  for (const { ref, note } of things) {
    const id = `${ref.kind} ${ref.name}`;
    const one = names.get(id) ?? { ref, keys: new Set(), notes: new Set(), factions: new Map() };
    one.keys.add(ref.key);
    one.factions.set(ref.faction?.name ?? "", ref.faction);
    if (note) one.notes.add(note);
    names.set(id, one);
  }
  return [...names.values()];
}

const and = new Intl.ListFormat("en-GB");

/** " of Severed Claws and Last Lords". Its name says nothing new, so whose it is stands there. */
function Whose({ factions }: OneName) {
  const own = [...factions.values()].filter((faction) => faction !== undefined);
  if (own.length === 0) return null;
  const words = [...own.map(({ name }) => name), ...(factions.has("") ? ["others"] : [])];
  let next = 0;
  return (
    <>
      {" of "}
      {and.formatToParts(words).map(({ type, value }, index) => {
        const faction = type === "element" ? own[next++] : undefined;
        return <Fragment key={index}>{faction ? <ThingLink thing={faction} /> : value}</Fragment>;
      })}
    </>
  );
}

function InOneLine({ names, most }: { names: OneName[]; most: number }) {
  const [isAll, setAll] = useState(false);
  // A button for a single name would take more room than the name.
  const isLong = names.length > most + 1;
  const isShort = isLong && !isAll;
  const shown = isShort ? names.slice(0, most) : names;
  const words = [...shown.map(({ ref }) => ref.name), ...(isShort ? ["more"] : [])];
  // The same button for both, or the keyboard would lose it: "and 7 more" is the last of the list, "Show fewer" stands behind it.
  const button = (
    <button key="more" className="link" aria-expanded={isAll} onClick={() => setAll(!isAll)}>
      {isAll ? "Show fewer" : `${names.length - most} more`}
    </button>
  );
  let next = 0;
  const list = and.formatToParts(words).map(({ type, value }, index) => {
    if (type === "literal") return <Fragment key={index}>{value}</Fragment>;
    const name = shown[next++];
    return name ? <OneThing key={index} {...name} /> : button;
  });
  // A wider space than between two names, and one that a line can end with.
  return isLong && isAll ? [...list, <Fragment key="space">{"\u2002"}</Fragment>, button] : list;
}

function OneThing({ ref: thing, keys, notes, children }: OneName & { children?: string }) {
  const words = [keys.size > 1 && `${keys.size}`, notes.size > 0 && anyOf([...notes])].filter(Boolean).join(", ");
  return (
    <>
      <ThingLink thing={thing}>{children}</ThingLink>
      {words && <span className="muted"> ({words})</span>}
    </>
  );
}
