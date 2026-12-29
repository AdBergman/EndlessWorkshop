import { useEffect, useRef, useState, type ReactNode } from "react";
import { useAddress, type AddressChanges, type OpenedAt } from "@/app/useAddress";
import styles from "./Filtered.module.css";
import type { TabsProps } from "./Tabs";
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

export interface FilteredProps {
  /** With how much is left: "24 of 212 units". */
  title: string;
  /** The longest that the title gets while somebody types into a box beside it. */
  widest?: string;
  /** How much is left, where the title says something else. */
  left?: string;
  tabs?: TabsProps;
  /** The other lists of a section, where they are the way about: at the left under the filters, and open at first. */
  nav?: { name: string; content: ReactNode };
  /** What has to be seen without opening anything, beside the title. */
  inLine?: ReactNode;
  /** Without any of these there is no button for them. */
  filters?: Filter[];
  /** The box for a search in this list, before the choices. */
  search?: ReactNode;
  /** What asks for something else than a choice, after them. */
  more?: ReactNode;
  /** What is on besides the choices, under its name in the address. Off without words. */
  others?: { name: string; words?: string | false; icon?: ReactNode }[];
  /** Where the filters stand, when that is not the address: useStep. */
  step?: Pick<OpenedAt, "params" | "filterBy">;
  /** For a page where a filter changes more than itself. */
  onChange?: (changes: AddressChanges) => void;
  onReset?: () => void;
  /** What belongs to the whole list, at the right end of the line. */
  whole?: ReactNode;
  children: ReactNode;
}

/** A list with its title line and its filters. These stand at the left, over the page in a small window, and are closed at first. */
export function Filtered(props: FilteredProps) {
  const { title, widest, left, tabs, nav, inLine, filters = [], search, more, others = [], step, onChange, onReset, whole, children } = props;
  const address = useAddress();
  const { params, filterBy } = step ?? address;
  const change = onChange ?? filterBy;
  const isSmall = useMedia("(max-width: 1000px)");
  // Whoever works with them open finds them open. Over the page they would hide it.
  const [isKeptOpen, keepOpen] = useKept("filtersOpen", isTrue);
  const [isNavClosed, closeNav] = useKept("navClosed", isTrue);
  /** What lies over the page. */
  const [over, setOver] = useState<"filters" | "nav">();
  const hasFilters = filters.length > 0 || !!search || !!more;
  const isOpen = hasFilters && (isSmall ? over === "filters" : isKeptOpen);
  const isNavOpen = !!nav && (isSmall ? over === "nav" : !isNavClosed);

  const chosen = filters.map(({ name, options, isInTitle }) => {
    const option = options.find(({ value }) => value === params.get(name));
    return { name, words: !isInTitle && option && (option.words ?? option.name), icon: option?.icon };
  });
  const on = [...chosen, ...others].flatMap(({ name, words, icon }) => (words ? { name, words, icon: name === "faction" && icon } : []));
  const all = isOpen && (
    <>
      {search}
      {filters.map((filter) => (
        <Choices key={filter.name} {...filter} chosen={params.get(filter.name)} onChoose={(value) => change({ [filter.name]: value })} />
      ))}
      {more}
      {on.length > 0 && onReset && (
        <button className="link" onClick={() => thenToCount(onReset)}>
          Take all filters off
        </button>
      )}
    </>
  );
  const isBeside = (isOpen || isNavOpen) && !isSmall;
  const filterPlace = isOpen && !isSmall && (
    <aside id="filters" aria-label="Filters" className={styles.filters}>
      {all}
    </aside>
  );
  return (
    <>
      <TitleLine title={title} isCount widest={widest} tabs={tabs}>
        {inLine}
        {on.length > 0 && (
          <ul aria-label="Filters that are on" className={styles.on}>
            {left && <li className={styles.left}>{left}</li>}
            {on.map(({ name, words, icon }) => (
              <li key={name}>
                <button
                  className={name === "faction" ? styles.faction : undefined}
                  aria-label={`Remove the filter ${words}`}
                  onClick={() => thenToCount(() => change({ [name]: null }))}
                >
                  {icon}
                  {words} <span>×</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {nav && (
          <button aria-expanded={isNavOpen} aria-controls="nav" onClick={() => (isSmall ? setOver("nav") : closeNav(() => isNavOpen))}>
            {nav.name}
          </button>
        )}
        {hasFilters && (
          <button aria-expanded={isOpen} aria-controls="filters" onClick={() => (isSmall ? setOver("filters") : keepOpen(() => !isOpen))}>
            Filters {on.length > 0 && <b className={styles.amount}>{on.length}</b>}
          </button>
        )}
        {whole && <div className={styles.whole}>{whole}</div>}
      </TitleLine>
      <div className={styles.board}>
        {/* Both go by together. */}
        {nav && isBeside ? (
          <div className={styles.side}>
            {filterPlace}
            {isNavOpen && <div id="nav">{nav.content}</div>}
          </div>
        ) : (
          filterPlace
        )}
        {isSmall && over && (
          <OverThePage key={over} id={over} name={over === "nav" ? nav!.name : "Filters"} title={left ?? title} onClose={() => setOver(undefined)}>
            {over === "nav" ? nav!.content : all}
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

interface OverThePageProps {
  id: "filters" | "nav";
  name: string;
  /** Of the list under it. */
  title: string;
  onClose: () => void;
  children: ReactNode;
}

function OverThePage({ id, name, title, onClose, children }: OverThePageProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);
  const close = () => dialog.current?.close();
  return (
    <dialog ref={dialog} id={id} aria-label={name} className={`${styles.filters} ${styles.over}`} closedby="any" onClose={onClose}>
      <div className={styles.head}>
        <h2>{name}</h2>
        <button onClick={close}>Close</button>
      </div>
      {id === "nav" ? (
        // Whoever follows a link in it has found the way.
        <div onClick={({ target }) => (target as Element).closest("a") && close()}>{children}</div>
      ) : (
        <>
          {children}
          <button className={styles.show} onClick={close}>
            Show {title}
          </button>
        </>
      )}
    </dialog>
  );
}
