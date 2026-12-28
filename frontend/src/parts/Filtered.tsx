import { useEffect, useRef, useState, type ReactNode } from "react";
import { useAddress, type AddressChanges } from "@/app/useAddress";
import styles from "./Filtered.module.css";
import type { Tab } from "./Tabs";
import { thenToCount } from "./thenToCount";
import { TitleLine } from "./TitleLine";
import { useKept } from "./useKept";
import { useMedia } from "./useMedia";

/** One choice of several, or none. */
export interface Filter {
  /** In the address. */
  name: string;
  title: string;
  /** What its title leaves open. */
  note?: string;
  /** The title of the page says it already: "24 units of the Tahuks". */
  isInTitle?: true;
  options: FilterOption[];
  /** How much would be left with an option, together with the other filters. Asked only while the filters are open. Undefined: not known. */
  count?: (value: string) => number | undefined;
}

export interface FilterOption {
  value: string;
  name: string;
  /** In the title, where it stands without the name of its filter: "Good against Ranged". */
  words?: string;
  icon?: ReactNode;
}

interface FilteredProps {
  /** With how much is left: "24 of 212 units". */
  title: string;
  tabs?: { label: string; tabs: Tab[] };
  filters: Filter[];
  /** The box for a search in this list, before the choices. */
  search?: ReactNode;
  /** What asks for something else than a choice, after them. */
  more?: ReactNode;
  /** What is on besides the choices, under its name in the address. Off without words. */
  others?: { name: string; words?: string | false }[];
  /** For a page where a filter changes more than itself. */
  onChange?: (changes: AddressChanges) => void;
  onReset: () => void;
  /** What belongs to the whole list, at the right end of the line. */
  whole?: ReactNode;
  children: ReactNode;
}

/** A list with its title line and its filters. These stand at the left, over the page in a small window, and are closed at first. */
export function Filtered({ title, tabs, filters, search, more, others = [], onChange, onReset, whole, children }: FilteredProps) {
  const { params, adjust } = useAddress();
  const change = onChange ?? adjust;
  const isSmall = useMedia("(max-width: 1000px)");
  // Whoever works with them open finds them open. Over the page they would hide it.
  const [isKeptOpen, keepOpen] = useKept("filtersOpen", isTrue);
  const [isOver, setOver] = useState(false);
  const isOpen = isSmall ? isOver : isKeptOpen;

  const chosen = filters.map(({ name, options, isInTitle }) => {
    const option = options.find(({ value }) => value === params.get(name));
    return { name, words: !isInTitle && option && (option.words ?? option.name) };
  });
  const on = [...chosen, ...others].flatMap(({ name, words }) => (words ? { name, words } : []));
  const all = isOpen && (
    <>
      {search}
      {filters.map((filter) => (
        <Choices key={filter.name} {...filter} chosen={params.get(filter.name)} onChoose={(value) => change({ [filter.name]: value })} />
      ))}
      {more}
      {on.length > 0 && (
        <button className="link" onClick={() => thenToCount(onReset)}>
          Take all filters off
        </button>
      )}
    </>
  );
  return (
    <>
      <TitleLine title={title} isCount tabs={tabs}>
        {on.length > 0 && (
          <ul aria-label="Filters that are on" className={styles.on}>
            {on.map(({ name, words }) => (
              <li key={name}>
                <button aria-label={`Remove the filter ${words}`} onClick={() => thenToCount(() => change({ [name]: null }))}>
                  {words} <span>×</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <button aria-expanded={isOpen} aria-controls="filters" onClick={() => (isSmall ? setOver(true) : keepOpen(() => !isOpen))}>
          Filters {on.length > 0 && <b className={styles.amount}>{on.length}</b>}
        </button>
        {whole && <div className={styles.whole}>{whole}</div>}
      </TitleLine>
      <div className={styles.board}>
        {isOpen && !isSmall && (
          <aside id="filters" aria-label="Filters" className={styles.filters}>
            {all}
          </aside>
        )}
        {isOver && isSmall && (
          <OverThePage title={title} onClose={() => setOver(false)}>
            {all}
          </OverThePage>
        )}
        <div className={styles.list}>{children}</div>
      </div>
    </>
  );
}

const isTrue = (kept: unknown) => kept === true;

interface ChoicesProps extends Filter {
  chosen: string | null;
  onChoose: (value: string | null) => void;
}

function Choices({ title, note, options, count, chosen, onChoose }: ChoicesProps) {
  return (
    <div role="group" aria-label={title}>
      <h2>{title}</h2>
      {note && <p className={styles.note}>{note}</p>}
      <ul>
        {options.map(({ value, name, icon }) => {
          const isOn = value === chosen;
          const amount = count?.(value);
          return (
            <li key={value}>
              {/* Pressed again it goes. */}
              <button aria-pressed={isOn} disabled={amount === 0 && !isOn} onClick={() => onChoose(isOn ? null : value)}>
                {icon}
                <span>{name}</span> {amount !== undefined && <small>{amount}</small>}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function OverThePage({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);
  const close = () => dialog.current?.close();
  return (
    <dialog ref={dialog} id="filters" aria-label="Filters" className={`${styles.filters} ${styles.over}`} closedby="any" onClose={onClose}>
      <div className={styles.head}>
        <h2>Filters</h2>
        <button onClick={close}>Close</button>
      </div>
      {children}
      <button className={styles.show} onClick={close}>
        Show {title}
      </button>
    </dialog>
  );
}
