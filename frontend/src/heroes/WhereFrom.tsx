import { Link } from "react-router-dom";
import type { LootPlace } from "@/game/equipmentTypes";
import { forWhom, useFactions } from "@/game/forWhom";
import { isFor } from "@/game/isFor";
import { answerInWords, wayOf } from "@/game/sources";
import { ThingLink } from "@/game/ThingLink";
import type { Ref, Source } from "@/game/types";
import { OpenedList } from "@/parts/Opened";
import type { KnownItem } from "./itemList";
import { battlesOf, worldHeroesOf, type Battle } from "./itemPlaces";
import { oneOf } from "./itemWords";

interface WhereFromProps {
  item: KnownItem;
  items: KnownItem[];
  loot: LootPlace[];
  faction?: Ref;
}

/** Every place and every way that can give an item. */
export function WhereFrom({ item, items, loot, faction }: WhereFromProps) {
  const factions = useFactions(item.sources);
  const heroes = item.sources.filter(({ way }) => way === "heroGear");
  const others = item.sources.filter(({ way }) => way !== "heroGear" && way !== "worldHero");
  // What the chosen faction can have stands first.
  const ways = [...worldHeroesOf(item.sources), ...others].toSorted((a, b) => Number(isFor(b, faction)) - Number(isFor(a, faction)));
  const sharing = (amount: number) => <span className="muted">, {amount === 1 ? "only this item" : `one of ${amount} items`}</span>;
  return (
    <>
      <OpenedList>
        {item.loot
          .filter((place) => loot[place].where !== "battle")
          .map((place) => (
            <li key={place}>
              {placeInWords(loot[place])}
              {sharing(items.filter((other) => other.loot.includes(place)).length)}
            </li>
          ))}
        {battlesOf(item, loot, items).map((battle) => (
          <li key={battle.names.join()}>
            After a battle with {enemiesInWords(battle)}
            {sharing(battle.items)}
            {battle.against.length > fewEnemies && (
              <p>
                <small>The factions: {namesOf(battle).join(", ")}</small>
              </p>
            )}
          </li>
        ))}
        {heroes.length > 3 && (
          <li>
            <Link to={`/heroes?with=${encodeURIComponent(item.ref.key)}`}>{heroes.length} heroes</Link> come with it
          </li>
        )}
        {heroes.length <= 3 && heroes.map(({ from }) => <li key={from?.key}>{from && <ThingLink thing={from} />} comes with it</li>)}
        {/* Some quests stand twice in the game's file, one for each story of a faction. */}
        {[...new Map(ways.map((source) => [wayInWords(source, faction, factions).join(), source]))].map(([words, source]) => (
          <Way key={words} words={wayInWords(source, faction, factions)} from={source.from} />
        ))}
      </OpenedList>
      {item.loot.length > 0 && <small>The game's data does not say how likely each is.</small>}
    </>
  );
}

function placeInWords({ where, dangerLevel, names }: LootPlace): string {
  if (where === "fortress") return `In a Fortress${dangerLevel ? ` of danger level ${dangerLevel}` : ""} (${names.join(", ")})`;
  if (where === "questCuriosity") return `In a Curiosity that only a quest or an event puts on the map: ${names.join(", ")}`;
  return `In a Curiosity named ${oneOf(names)}`;
}

/** More do not fit into the line. They stand under it. */
const fewEnemies = 3;

const namesOf = ({ against }: Battle) => against.map(({ name }) => name).sort();

function enemiesInWords(battle: Battle): string {
  const factions = namesOf(battle);
  return oneOf([...(factions.length > fewEnemies ? [`one of ${factions.length} factions`] : factions), ...battle.names]);
}

/** The kind of way, its name, and what has to be known of it. */
function wayInWords(source: Source, faction: Ref | undefined, factions: Ref[] | undefined): [string, string | undefined, ...string[]] {
  const { way, from, name, era, onlyFor, sometimes, oneOfSeveral, oneOf } = source;
  const details = [
    era && `Era ${era}`,
    // Never of a quest: an earlier answer can lead past the step that gives it, and the game's data does not say so.
    oneOf ? `one of ${oneOf} items` : oneOfSeveral ? "can give it" : way === "technology" && !sometimes && "gives it",
    answerInWords(source),
    sometimes && "not in every version of it",
    // A chosen faction knows that it is meant.
    onlyFor.length > 0 && (!faction || !isFor(source, faction)) && forWhom(onlyFor, factions),
  ].filter((words) => typeof words === "string");
  return [wayOf(source), from?.name ?? name, ...details];
}

function Way({ words: [way, name, ...details], from }: { words: ReturnType<typeof wayInWords>; from?: Ref }) {
  return (
    <li>
      <span className="muted">
        {way}
        {name && ": "}
      </span>
      {from ? <ThingLink thing={from} /> : name}
      {details.length > 0 && <span className="muted">, {details.join(", ")}</span>}
    </li>
  );
}
