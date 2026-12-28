import { useEffect, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { Answer } from "@/game/Answer";
import { FactionDot } from "@/game/FactionDot";
import { useAnswer } from "@/game/load";
import { useMyGame, type MyGame as Game } from "@/game/myGame";
import type { InfoAnswer } from "@/game/types";
import { sections, type Section } from "./sections";
import { useAddress, type AddressChanges } from "./useAddress";
import { usePopup } from "./usePopup";
import styles from "./MyGame.module.css";

/** The faction and the Era a reader plays, and the panel to choose them. */
export function MyGame() {
  const [{ faction, era }] = useMyGame();
  const { button, popup, isOpen, toggle } = usePopup();
  const words = [faction?.name, era && `Era ${era}`].filter(Boolean).join(" · ");
  return (
    <div className={styles.myGame}>
      <button
        ref={button}
        className={styles.button}
        aria-label={words ? `My faction: ${words}` : undefined}
        aria-expanded={isOpen}
        aria-controls="my-game"
        onClick={toggle}
      >
        {faction && (
          <>
            <FactionDot faction={faction} />
            <span className={styles.name}>{faction.name}</span>
          </>
        )}
        <span>{!words ? "My faction" : era && `${faction ? " · " : ""}Era ${era}`}</span>
      </button>
      <section ref={popup} id="my-game" aria-label="My faction" hidden={!isOpen} className={styles.panel}>
        {isOpen && (
          <Answer of="factions">
            <Choices />
          </Answer>
        )}
      </section>
    </div>
  );
}

/** "Units, Technologies and Cities". */
const inWords = new Intl.ListFormat("en-GB");

function Choices() {
  const info = useAnswer<InfoAnswer>("/info");
  const [game, keep] = useMyGame();
  const { faction, era } = game;
  const changePage = useFiltersOfPage();

  // A faction that is gone from the game counts as not chosen, and one that has a new name gets it.
  useEffect(() => {
    if (!faction || !info) return;
    const known = info.majorFactions.find((one) => one.key === faction.key);
    if (known?.name === faction.name) return;
    const right = known && { key: known.key, name: known.name };
    keep((before) => (before.faction?.key === faction.key ? { ...before, faction: right } : before));
  }, [info, faction, keep]);

  /** Only the half that was pressed: the other may have changed in another tab. */
  const choose = (change: Game) => {
    keep((before) => ({ ...before, ...change }));
    changePage?.(game, { ...game, ...change });
  };
  const namesOf = (some: Section[]) => inWords.format(some.map((section) => section.name));
  const withFaction = sections.filter((section) => section.startFilters);
  const withEra = withFaction.filter(({ startFilters, startPlace }) => startFilters?.({ era: 1 }).era || startPlace?.({ era: 1 }));
  const others = withFaction.filter((section) => !withEra.includes(section));
  return (
    <>
      <Choice title="My faction" className={styles.factions}>
        {info?.majorFactions.map(({ key, name }) => {
          const isMine = key === faction?.key;
          return (
            <button key={key} aria-pressed={isMine} onClick={() => choose({ faction: isMine ? undefined : { key, name } })}>
              <FactionDot faction={{ key }} />
              {name}
            </button>
          );
        })}
      </Choice>
      <Choice title="My Era" className={styles.eras}>
        {Array.from({ length: info?.eras ?? 0 }, (_, index) => index + 1).map((one) => (
          <button
            key={one}
            aria-label={`Era ${one}`}
            aria-pressed={one === era}
            onClick={() => choose({ era: one === era ? undefined : one })}
          >
            {one}
          </button>
        ))}
      </Choice>
      <small>
        {namesOf(withEra)} open with these{others.length > 0 && `, ${namesOf(others)} with the faction`}
        {changePage && ", and this page follows"}. Links from others stay as they are. Kept in this browser only.
      </small>
      <button className="quiet" onClick={() => choose({ faction: undefined, era: undefined, technologies: undefined })}>
        Clear
      </button>
    </>
  );
}

function Choice({ title, className, children }: { title: string; className: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={title}>
      <p className="kicker" aria-hidden="true">
        {title}
      </p>
      <div className={className}>{children}</div>
    </div>
  );
}

/** A page that opens with My game changes with it. That is a new step, so Back undoes it. Undefined on the other pages. */
function useFiltersOfPage() {
  const { pathname } = useLocation();
  // Not the page of one thing below it: that is not about what one plays.
  const section = sections.find(({ address }) => address === pathname);
  const { params, go } = useAddress();
  const { startFilters: filtersOf, startPlace: placeOf } = section ?? {};
  if (!filtersOf) return undefined;
  return (before: Game, after: Game) => {
    const [old, chosen] = [filtersOf(before), filtersOf(after)];
    const changes: AddressChanges = {};
    for (const name of Object.keys(chosen)) {
      if (chosen[name] === old[name] || chosen[name] === params.get(name)) continue;
      // What is no longer chosen leaves the page only where it still stands.
      if (chosen[name] || old[name] === params.get(name)) changes[name] = chosen[name];
    }
    const place = placeOf?.(after);
    const isMoved = place !== placeOf?.(before);
    if (isMoved || Object.keys(changes).length > 0) go(changes, undefined, isMoved ? place : undefined);
  };
}
