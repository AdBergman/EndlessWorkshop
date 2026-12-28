import { useLayoutEffect, useRef, type MouseEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { contentsAddress } from "@/app/addresses";
import type { StepToThing, WhereFrom } from "@/app/whereFrom";
import { SideNav, small } from "@/parts/SideNav";
import { useMedia } from "@/parts/useMedia";
import { walkNames } from "@/parts/walkNames";
import type { CodexList } from "../lists";
import { useBeside, type Beside } from "./beside";
import { EffectIcon } from "./EffectIcon";
import styles from "./EntryNav.module.css";

interface EntryNavProps {
  /** The key of the entry. */
  here: string;
  list?: CodexList;
  /** The page that led to it. */
  from?: WhereFrom;
}

/** The way back, and what a reader has searched for or the list that an entry stands in: beside it, and in a small window as a line above it. */
export function EntryNav({ here, list, from }: EntryNavProps) {
  const isSmall = useMedia(small);
  const beside = useBeside(list, from);
  const back = <Back from={from} />;
  const names = beside && <Names {...beside} here={here} from={from} staysInList={!isSmall} />;
  if (isSmall) return <SideNav before={back} lists={beside ? [{ id: "list", label: beside.title, content: names }] : []} />;
  const content = (
    <>
      <div className={styles.top}>
        {back}
        {beside && <p className="kicker">{beside.title}</p>}
      </div>
      {names}
    </>
  );
  return <SideNav lists={[{ id: "list", label: beside?.title, content }]} />;
}

/** One step back in the browser brings the old page with its filters and its place. */
function Back({ from = { name: "The Codex", address: contentsAddress(), steps: 0 } }: Pick<EntryNavProps, "from">) {
  const navigate = useNavigate();
  const goBack = (event: MouseEvent) => {
    if (!from.steps || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    void navigate(-from.steps);
  };
  return (
    <Link to={from.address} className={styles.back} onClick={goBack}>
      ← {from.name}
    </Link>
  );
}

interface NamesProps extends Beside {
  here: string;
  from?: WhereFrom;
  /** Whoever chooses a name goes on from there to the next, and does not begin at the top of the entry. */
  staysInList: boolean;
}

function Names({ title, rows, here, from, staysInList }: NamesProps) {
  const current = useRef<HTMLAnchorElement>(null);
  useLayoutEffect(() => bringIntoView(current.current), [rows, here]);
  const isThere = rows?.some(({ key }) => key === here);
  // Whoever goes through the list still gets back to the page they came from. One without steps is not behind them in the browser.
  const back = from && { ...from, steps: from.steps && from.steps + 1 };
  return (
    <nav aria-label={title} className={styles.list} onKeyDown={walkNames}>
      <ul>
        {rows?.map(({ key, name, address, thing, negative, kind }, index) => {
          const isHere = key === here;
          return (
            <li key={key}>
              <Link
                ref={isHere ? current : undefined}
                to={address}
                state={thing && ({ thing, from: back, staysInList } satisfies StepToThing)}
                aria-current={isHere ? "page" : undefined}
                // One stop for the Tab key. The arrows go from name to name.
                tabIndex={isHere || (!isThere && index === 0) ? 0 : -1}
                data-name
              >
                {thing && <EffectIcon thing={thing} isNegative={negative} />}
                <span>
                  {name}
                  {kind && <small>{kind}</small>}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Only inside the list: the page itself stays where it is. */
function bringIntoView(link: HTMLElement | null) {
  const box = link?.closest<HTMLElement>("aside, section");
  if (!link || !box) return;
  const [name, view] = [link.getBoundingClientRect(), box.getBoundingClientRect()];
  const top = parseFloat(getComputedStyle(link).scrollMarginTop) || 0;
  if (name.top < view.top + top || name.bottom > view.bottom) box.scrollTop += name.top - view.top - view.height / 2;
}
