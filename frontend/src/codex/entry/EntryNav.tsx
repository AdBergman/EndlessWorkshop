import { useLayoutEffect, useRef, type MouseEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { contentsAddress, entryAddress } from "@/app/addresses";
import type { StepToThing, WhereFrom } from "@/app/whereFrom";
import { SideNav, small } from "@/parts/SideNav";
import { useMedia } from "@/parts/useMedia";
import { walkNames } from "@/parts/walkNames";
import { useRowsOf, type CodexList } from "../lists";
import { EffectIcon } from "./EffectIcon";
import styles from "./EntryNav.module.css";

interface EntryNavProps {
  /** The key of the entry. */
  here: string;
  list?: CodexList;
  /** The page that led to it. */
  from?: WhereFrom;
}

/** The way back, and the list that an entry stands in: beside it, and in a small window as a line above it. */
export function EntryNav({ here, list, from }: EntryNavProps) {
  const isSmall = useMedia(small);
  const back = <Back from={from} />;
  const names = list && <Names key={list.name} here={here} list={list} from={from} />;
  if (isSmall) return <SideNav before={back} lists={list ? [{ id: "list", label: list.name, content: names }] : []} />;
  const content = (
    <>
      <div className={styles.top}>
        {back}
        {list && <p className="kicker">{list.name}</p>}
      </div>
      {names}
    </>
  );
  return <SideNav lists={[{ id: "list", label: list?.name, content }]} />;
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

function Names({ here, list, from }: { here: string; list: CodexList; from?: WhereFrom }) {
  const rows = useRowsOf(list);
  const current = useRef<HTMLAnchorElement>(null);
  useLayoutEffect(() => bringIntoView(current.current), [rows, here]);
  const isThere = rows?.some(({ ref }) => ref.key === here);
  return (
    <nav aria-label={list.name} className={styles.list} onKeyDown={walkNames}>
      <ul>
        {rows?.map(({ ref: thing, negative }, index) => {
          const isHere = thing.key === here;
          return (
            <li key={thing.key}>
              <Link
                ref={isHere ? current : undefined}
                to={entryAddress(thing)}
                // Whoever goes through the list still gets back to the page they came from.
                state={{ thing, from: from && { ...from, steps: from.steps + 1 } } satisfies StepToThing}
                aria-current={isHere ? "page" : undefined}
                // One stop for the Tab key. The arrows go from name to name.
                tabIndex={isHere || (!isThere && index === 0) ? 0 : -1}
                data-name
              >
                <EffectIcon thing={thing} isNegative={negative} />
                <span>{thing.name}</span>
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
