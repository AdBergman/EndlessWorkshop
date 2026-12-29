import { use, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { PlaceName } from "@/app/whereFrom";
import { TabTitle } from "@/components/Seo/TabTitle";
import { CopyButton } from "@/parts/CopyButton";
import { Icon, type IconProps } from "@/parts/Icon";
import { Key } from "@/parts/Key";
import { StandsAlone } from "@/parts/standsAlone";
import { phone, useMedia } from "@/parts/useMedia";
import type { Opened as OpenedThing } from "@/parts/useOpened";
import { FoldedValues } from "./FoldedValues";
import styles from "./Opened.module.css";
import type { ThingWithFiles } from "./types";

interface OpenedProps {
  /** What it shows: "Unit". */
  kind: string;
  opened: OpenedThing<{ ref: { key: string; name: string } }>;
  /**
   * 3: the children are how it looks, what it does, and the facts. 2: the same without a picture. Without it any number of parts flows in
   * columns, and at their end stands the key. In places it belongs under the facts: ForModders.
   */
  inPlaces?: 2 | 3;
  /** It is nothing of the game, such as a City of a match, so its key says nothing. */
  hidesKey?: true;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

/** The details of the open row. A DataTable puts them under it. */
export function Opened({ kind, opened, inPlaces, hidesKey, className = "", style, children }: OpenedProps) {
  const { shown, gone, title, close } = opened;
  const box = useRef<HTMLElement>(null);
  const onPhone = useMedia(phone);
  const isLong = useIsLong(box, shown?.ref.key ?? gone);
  if (!shown && !gone) return null;
  return (
    <section
      ref={box}
      aria-label={`${kind} details`}
      data-details
      className={`${styles.opened} ${inPlaces && shown ? `${styles.places} ${inPlaces === 2 ? styles.two : ""}` : styles.flowing} ${className}`}
      style={style}
    >
      {title && <TabTitle title={title} />}
      <button className={`quiet ${styles.close}`} aria-label="Close details" onClick={close}>
        ✕
      </button>
      {/* The row above has the name for who sees it. */}
      {shown && !use(StandsAlone) && <h2 className="heard">{shown.ref.name}</h2>}
      <PlaceName value={shown?.ref.name}>{children}</PlaceName>
      {shown && !inPlaces && !hidesKey && <ForModders thing={shown} />}
      {onPhone && isLong && (
        <button className={styles.foot} onClick={close}>
          Close
        </button>
      )}
    </section>
  );
}

/** Whether its end can be read while its beginning, with the cross, is out of the window. What it has can come later. */
function useIsLong(box: RefObject<HTMLElement | null>, open: string | undefined): boolean {
  const [isLong, setLong] = useState(false);
  useLayoutEffect(() => {
    if (!box.current || !window.ResizeObserver) return;
    const observer = new ResizeObserver(([{ contentRect }]) => setLong(contentRect.height > 0.8 * window.innerHeight));
    observer.observe(box.current);
    return () => observer.disconnect();
  }, [box, open]);
  return isLong;
}

interface NameAloneProps {
  name: string;
  /** As in a row. Undefined where the game has none. */
  icon?: IconProps;
  isOutside: boolean;
}

/** Over the places of details that stand alone. In a table the name stands in the row above, with its icon. */
export function NameAlone({ name, icon, isOutside }: NameAloneProps) {
  if (!use(StandsAlone)) return null;
  return (
    <div className={styles.name}>
      {icon && <Icon {...icon} className={styles.icon} />}
      <div>
        <h2>{name}</h2>
        {isOutside && <small>Outside the current filters</small>}
      </div>
    </div>
  );
}

type Filed = ThingWithFiles & { ref: { key: string } };

interface ForModdersProps {
  thing: Filed;
  /** ValuesInFiles stand under what the thing does. */
  valuesAreApart?: true;
}

/** The game's own key, everything the data has of a thing as it is, and what the game's files have besides, if anything. */
export function ForModders({ thing, valuesAreApart }: ForModdersProps) {
  return (
    <div className={styles.forModders}>
      <code>
        <Key of={thing.ref.key} />
      </code>
      <p>
        <CopyButton text={() => thing.ref.key}>Copy the key</CopyButton>{" "}
        <CopyButton text={() => JSON.stringify(thing, null, 2)}>Copy its data</CopyButton>
      </p>
      {!valuesAreApart && <Values of={thing} />}
    </div>
  );
}

/** What the game's files have of a thing, in the wide place of a row that has little to say there. */
export const ValuesInFiles = ({ thing }: { thing: Filed }) =>
  thing.inFiles && (
    <div className={styles.apart}>
      <Values of={thing} />
    </div>
  );

const Values = ({ of: { ref, inFiles } }: { of: Filed }) => inFiles && <FoldedValues key={ref.key} of={ref.key} has={inFiles} />;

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
  const known = facts.filter(([, value]) => value);
  if (known.length === 0) return null;
  return (
    <dl className={styles.facts}>
      {known.map(([name, value]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
