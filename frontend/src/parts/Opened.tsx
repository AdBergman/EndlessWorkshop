import type { CSSProperties, ReactNode } from "react";
import { PlaceName } from "@/app/whereFrom";
import { TabTitle } from "@/components/Seo/TabTitle";
import { CopyButton } from "./CopyButton";
import styles from "./Opened.module.css";
import type { Opened as OpenedThing } from "./useOpened";

interface OpenedProps {
  /** What it shows: "Unit". */
  kind: string;
  opened: OpenedThing<{ ref: { key: string; name: string } }>;
  /** The children are three: how it looks, what it does, and the facts. Without it any number of parts flows in columns. */
  inPlaces?: true;
  /** It is nothing of the game, such as a City of a match, so its key says nothing. */
  hidesKey?: true;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

/** The details of the open row. A DataTable puts them under it. */
export function Opened({ kind, opened, inPlaces, hidesKey, className = "", style, children }: OpenedProps) {
  const { shown, gone, title, close } = opened;
  if (!shown && !gone) return null;
  return (
    <section
      aria-label={`${kind} details`}
      data-details
      className={`${styles.opened} ${inPlaces && shown ? styles.places : styles.flowing} ${className}`}
      style={style}
    >
      {title && <TabTitle title={title} />}
      <button className={`quiet ${styles.close}`} aria-label="Close details" onClick={close}>
        ✕
      </button>
      <PlaceName value={shown?.ref.name}>{children}</PlaceName>
      {shown && !inPlaces && !hidesKey && <ForModders thing={shown} />}
    </section>
  );
}

/** The game's own key, and everything the data has of a thing, as it is. */
export function ForModders({ thing }: { thing: { ref: { key: string } } }) {
  return (
    <div className={styles.forModders}>
      <code>{thing.ref.key}</code>
      <p>
        <CopyButton text={() => thing.ref.key}>Copy the key</CopyButton>{" "}
        <CopyButton text={() => JSON.stringify(thing, null, 2)}>Copy its data</CopyButton>
      </p>
    </div>
  );
}

/** The lines of a section. */
export function OpenedList({ children }: { children: ReactNode }) {
  return <ul className={styles.list}>{children}</ul>;
}

interface OpenedSectionProps {
  title: string;
  /** Stands across from the title: what everything in the section holds for. */
  note?: string;
  children: ReactNode;
}

export function OpenedSection({ title, note, children }: OpenedSectionProps) {
  return (
    <section className={styles.section}>
      <div className={styles.title}>
        <h3>{title}</h3>
        {note && <small>{note}</small>}
      </div>
      {children}
    </section>
  );
}

/** Short facts under each other, with their names at the left. One without a value is left out. */
export function Facts({ facts }: { facts: [name: string, value: ReactNode][] }) {
  return (
    <dl className={styles.facts}>
      {facts.map(
        ([name, value]) =>
          value && (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ),
      )}
    </dl>
  );
}
