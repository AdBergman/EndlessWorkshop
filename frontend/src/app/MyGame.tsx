import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { Answer } from "@/game/Answer";
import { Emblem } from "@/game/Emblem";
import { factionColor } from "@/game/factionColor";
import { useAnswer } from "@/game/load";
import { useMyGame, type MyGame as Game } from "@/game/myGame";
import type { Named } from "@/game/named";
import type { InfoAnswer } from "@/game/types";
import { allOf } from "@/game/words";
import { headingId } from "@/parts/groupPlace";
import { Icon } from "@/parts/Icon";
import { sections } from "./sections";
import { useAddress, type AddressChanges } from "./useAddress";
import { usePopup } from "./usePopup";
import styles from "./MyGame.module.css";

/** The faction and the Era a reader plays, and the panel to choose them. */
export function MyGame() {
  const [{ faction, era }] = useMyGame();
  // The button of a page without a script leads here.
  const { button, popup, isOpen, close, toggle } = usePopup({ isOpenAtFirst: useLocation().hash === "#my-game" });
  const words = [faction?.name, era && `Era ${era}`].filter(Boolean).join(", ");
  return (
    <div className={styles.myGame}>
      <button
        ref={button}
        className="site-mine"
        aria-label={words ? `My faction: ${words}` : undefined}
        aria-expanded={isOpen}
        aria-controls="my-game"
        onClick={toggle}
      >
        {faction && (
          <>
            <Emblem faction={faction} />
            <span className={styles.name}>{faction.name}</span>
          </>
        )}
        {!words && "My faction"}
        {era && <span className={styles.era}>Era {era}</span>}
      </button>
      <section ref={popup} id="my-game" aria-label="My faction" hidden={!isOpen} className={styles.panel}>
        {isOpen && (
          <Answer of="factions">
            <Choices onChosen={close} />
          </Answer>
        )}
      </section>
    </div>
  );
}

/** "Units, Cities and Quests", or those that open with the faction alone. */
const openWith = (era: boolean) => allOf(sections.filter(({ startFilters, usesEra }) => startFilters && !!usesEra === era).map(({ name }) => name));

/** Every choice closes the panel: it lies over the rows that have just changed. */
function Choices({ onChosen }: { onChosen: () => void }) {
  const info = useAnswer<InfoAnswer>("/info");
  const [game, keep] = useMyGame();
  const { faction, era } = game;
  const page = useOpenPage();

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
    const place = page?.change(game, { ...game, ...change });
    onChosen();
    // The page has gone to that Era, and so does the keyboard.
    if (place) document.getElementById(headingId(place.slice(1)))?.focus({ preventScroll: true });
  };
  /** Also when it was chosen before, and the page has another one by now. */
  const play = (chosen: Named | undefined) => {
    keep((before) => ({ ...before, faction: chosen }));
    page?.change({ ...game, faction: page.faction }, { ...game, faction: chosen });
    onChosen();
  };
  const showMinor = () => {
    page?.showMinor?.();
    onChosen();
  };
  return (
    <>
      <div className={styles.head}>
        <p>
          {openWith(true)} open with both, {openWith(false)} with the faction
        </p>
        <button className="quiet" onClick={() => choose({ faction: undefined, era: undefined })}>
          Clear
        </button>
      </div>
      <div className={styles.eras}>
        <span aria-hidden="true">Era</span>
        <div role="group" aria-label="My Era">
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
        </div>
      </div>
      <div role="group" aria-label="My faction" className={styles.factions}>
        {info?.majorFactions.map(({ key, name }) => {
          const isMine = key === faction?.key;
          return (
            <button key={key} aria-pressed={isMine} onClick={() => play({ key, name })}>
              <span>
                <Emblem faction={{ key }} />
              </span>
              {name}
            </button>
          );
        })}
        <hr />
        {page?.showMinor && (
          <button aria-pressed={page.isMinor} onClick={showMinor}>
            <span>
              <Icon src="/svg/common/UI_Common_MinorVillage.svg" color={factionColor(undefined)} />
            </span>
            Minor factions
          </button>
        )}
        <button aria-pressed={!faction && !page?.faction} onClick={() => play(undefined)}>
          <span />
          All
        </button>
      </div>
    </>
  );
}

/** The page that is open, if it opens with My game. A choice changes it with a new step, so Back undoes it. */
function useOpenPage() {
  const { pathname } = useLocation();
  // Not the page of one thing below it: that is not about what one plays.
  const section = sections.find(({ address }) => address === pathname);
  const { params, go } = useAddress();
  const { startFilters: filtersOf, placeOfChoice: placeOf, ofMinorFactions: minor } = section ?? {};
  if (!filtersOf) return undefined;
  const key = params.get("faction");
  return {
    /** Whatever it shows of factions now. */
    faction: key ? { key, name: key } : undefined,
    showMinor: minor && (() => go(minor)),
    isMinor: minor && key === minor.faction,
    /** @return the place to which the page goes, if it has one for the choice */
    change: (before: Game, after: Game): string | undefined => {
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
      return isMoved ? place : undefined;
    },
  };
}
