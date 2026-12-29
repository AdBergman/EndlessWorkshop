import { useEffect, useRef, useState, type ReactNode } from "react";
import { useAddress, type AddressChanges, type OpenedAt } from "@/app/useAddress";
import styles from "./Filtered.module.css";
import { FoldButton } from "./HowItWorks";
import { Side, SideButton } from "./Side";
import board from "./Side.module.css";
import type { TabsProps } from "./Tabs";
import { thenToCount } from "./thenToCount";
import { TitleLine } from "./TitleLine";
import { Choice } from "./Toolbar";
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
  /** It takes no row away, so it is not counted. The words of its options say what it does. */
  hidesNothing?: true;
  options: FilterOption[];
  /** The words for no choice. With them it is a field in a title line: there are too many options for a button each. */
  all?: string;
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
  /** How much is left, where the title says something else. */
  left?: string;
  tabs?: TabsProps;
  /** The contents of a section, where they are the way about: at the left, and open at first. The filters are in there with them. */
  nav?: ReactNode;
  /** A search that is seen without opening anything. */
  box?: ReactNode;
  /** What has to be seen as well, beside the title. */
  inLine?: ReactNode;
  /** Without any of these there is no button for them. */
  filters?: Filter[];
  /** The box for a search in this list, before the choices. */
  search?: ReactNode;
  /** What they count is still on its way: no option says a number, and none is off. */
  isWaiting?: boolean;
  /** What asks for something else than a choice, after them. */
  more?: ReactNode;
  /** What is on besides the choices, under its name in the address. Off without words. */
  others?: { name: string; words?: string | false; icon?: ReactNode; hidesNothing?: true }[];
  /** Where the filters stand, when that is not the address: useStep. */
  step?: Pick<OpenedAt, "params" | "filterBy">;
  /** For a page where a filter changes more than itself. */
  onChange?: (changes: AddressChanges) => void;
  onReset?: () => void;
  /** What belongs to the whole list, at the right end of the line. */
  whole?: ReactNode;
  children: ReactNode;
}

/**
 * A list with its title line and its filters. These stand at the left, over the page in a small window, and are closed at first. In a
 * section with few of them they stand in the title line, where the window has room.
 */
export function Filtered(props: FilteredProps) {
  const { title, left, tabs, nav, box, inLine, search, isWaiting, more, others = [], step, onChange, onReset, whole, children } = props;
  const filters = (props.filters ?? []).map((filter) => (isWaiting ? { ...filter, count: undefined } : filter));
  const address = useAddress();
  const { params, filterBy } = step ?? address;
  const change = onChange ?? filterBy;
  const isSmall = useMedia("(max-width: 1000px)");
  // Whoever works with them open finds them open. Over the page they would hide it.
  const [isKeptOpen, keepOpen] = useKept("filtersOpen", isTrue);
  const [isNavClosed, closeNav] = useKept("navClosed", isTrue);
  /** It lies over the page. */
  const [isOver, setOver] = useState(false);
  const hasFilters = filters.length > 0 || !!search || !!more;
  const isInLine = !!tabs?.isAtEdge;
  const hasSide = !!nav || (hasFilters && !isInLine);
  const isOpen = hasSide && (isSmall ? isOver : nav ? !isNavClosed : isKeptOpen);

  const chosen = filters.map((filter) => {
    const option = filter.options.find(({ value }) => value === params.get(filter.name));
    return { ...filter, words: option && (option.words ?? option.name), icon: option?.icon, isSaid: filter.isInTitle || isInLine };
  });
  const on = [...chosen, ...others.map((one) => ({ ...one, isSaid: isInLine && one.name === "q" }))].filter(({ words }) => words);
  const marks = on.filter(({ isSaid }) => !isSaid);
  const amount = on.filter(({ hidesNothing }) => !hidesNothing).length;
  const choose = (name: string) => (value: string | null) => change({ [name]: value });
  const all = (
    <>
      {search}
      {filters.map((filter) => (
        <Choices key={filter.name} {...filter} chosen={params.get(filter.name)} onChoose={choose(filter.name)} />
      ))}
      {more}
      {on.length > 0 && onReset && (
        <button className="link" onClick={() => thenToCount(onReset)}>
          Take all filters off
        </button>
      )}
    </>
  );
  const id = nav ? "nav" : "filters";
  const name = nav ? "Contents" : "Filters";
  const toggle = () => (isSmall ? setOver(true) : nav ? closeNav(() => isOpen) : keepOpen(() => !isOpen));
  const button = hasSide && <SideButton name={name} opens={id} isOpen={isOpen} onPress={toggle} amount={nav ? 0 : amount} />;
  const content = nav ? (
    <>
      {hasFilters && (
        <div className={styles.fold}>
          <FoldButton opens="filters" isOpen={isKeptOpen} onPress={() => keepOpen(() => !isKeptOpen)}>
            Filters {amount > 0 && <b>{amount}</b>}
          </FoldButton>
          <div id="filters" className={styles.filters} hidden={!isKeptOpen}>
            {isKeptOpen && all}
          </div>
        </div>
      )}
      {nav}
    </>
  ) : (
    <div className={styles.filters}>{all}</div>
  );
  return (
    <div className={`${board.board} ${nav || box ? styles.withContents : ""}`}>
      {isOpen && !isSmall && (
        <Side id={id} label={nav ? undefined : name} head={button} onClose={toggle}>
          {content}
        </Side>
      )}
      {isOpen && isSmall && (
        <OverThePage id={id} name={name} title={left ?? title} hasFilters={hasFilters && (!nav || isKeptOpen)} onClose={() => setOver(false)}>
          {content}
        </OverThePage>
      )}
      <div className={board.list}>
        <TitleLine title={title} isCount side={isOpen && !isSmall ? null : button || undefined} tabs={tabs} box={box}>
          {inLine}
          {(marks.length > 0 || (on.length > 0 && left)) && (
            <ul aria-label="Filters that are on" className={styles.on}>
              {left && <li className={styles.left}>{left}</li>}
              {marks.map(({ name, words, icon }) => (
                <li key={name}>
                  <button
                    className={name === "faction" || name === "q" ? styles.quiet : undefined}
                    aria-label={`Remove the filter ${words}`}
                    onClick={() => thenToCount(() => change({ [name]: null }))}
                  >
                    {name === "faction" && icon}
                    {words} <span>×</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {(whole || (isInLine && hasFilters)) && (
            <div className={styles.whole}>
              {isInLine && search}
              {isInLine &&
                filters.map((filter) => (
                  <InLine key={filter.name} {...filter} chosen={params.get(filter.name)} onChoose={choose(filter.name)} />
                ))}
              {whole}
            </div>
          )}
        </TitleLine>
        {children}
      </div>
    </div>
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

/** One question in the title line, without the numbers: the headings of the table have them. */
function InLine({ title, all, options, count, chosen, onChoose }: ChoicesProps) {
  if (all) {
    return (
      <span className={styles.field}>
        <Choice label={title} all={all} options={options} value={chosen ?? ""} onChange={(value) => onChoose(value || null)} />
      </span>
    );
  }
  return (
    <div role="group" aria-label={title} className={styles.answers}>
      <span aria-hidden="true">{title}</span>
      {options.map(({ value, name }) => {
        const isOn = value === chosen;
        return (
          <button key={value} aria-pressed={isOn} disabled={count?.(value) === 0 && !isOn} onClick={() => onChoose(isOn ? null : value)}>
            {name}
          </button>
        );
      })}
    </div>
  );
}

interface OverThePageProps {
  id: "filters" | "nav";
  name: string;
  /** Of the list under it. */
  title: string;
  /** Some are in it, and can be seen. */
  hasFilters: boolean;
  onClose: () => void;
  children: ReactNode;
}

function OverThePage({ id, name, title, hasFilters, onClose, children }: OverThePageProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);
  const close = () => dialog.current?.close();
  return (
    <dialog ref={dialog} id={id} aria-label={name} className={styles.over} closedby="any" onClose={onClose}>
      <div className={styles.head}>
        <h2>{name}</h2>
        <button onClick={close}>Close</button>
      </div>
      {/* Whoever follows a link in it has found the way. */}
      <div onClick={({ target }) => (target as Element).closest("a") && close()}>{children}</div>
      {hasFilters && (
        <button onClick={close}>
          Show {title}
        </button>
      )}
    </dialog>
  );
}
