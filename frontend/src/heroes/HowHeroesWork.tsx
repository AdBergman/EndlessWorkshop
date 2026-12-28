import { EffectLines, GameText } from "@/game/GameText";
import type { Draft, HeroesAnswer, HeroRules, Seat } from "@/game/heroTypes";
import { ThingLink } from "@/game/ThingLink";
import type { Text } from "@/game/types";
import { Part } from "@/parts/HowItWorks";
import { counted, lineInWords } from "./words";

type Rules = Pick<HeroesAnswer, "rules" | "hirePrices" | "attributes" | "classes">;

/** What is the same for all heroes, said once. What the game's data does not say is left out. */
export function HowHeroesWork({ rules, hirePrices, attributes, classes }: Rules) {
  const { drafts, mercenaries, seats, seatChange, havenLevel } = rules;
  const described = classes.filter(({ text }) => text);
  return (
    <>
      {drafts && (
        <Part title="Hero Draft">
          <p>You take one of the Heroes that are offered:</p>
          <ul>
            {drafts.map((draft) => (
              <DraftLine key={draft.by.key} draft={draft} />
            ))}
          </ul>
          <p>They are Heroes of your faction, of minor factions, and of a major one whose Population lives in your empire.</p>
        </Part>
      )}
      <Mercenaries {...mercenaries} prices={hirePrices} />
      <Part title="Council">
        <p>A Hero in the Council stays on the map.</p>
        {seats && <Seats seats={seats} />}
        <p>
          Changes are free when a Monsoon starts
          {seatChange && `; otherwise ${dust(seatChange.first)}, and ${seatChange.more} more each time`}.
        </p>
      </Part>
      <Part title="Attributes">
        <ul>
          {attributes.map(({ ref, text = [], really }) => {
            const own = ownLinesOf(text, attributes.map((other) => other.text ?? []));
            return (
              <li key={ref.key}>
                <strong>{ref.name}</strong> {really ? <EffectLines effects={[{ text: own, really }]} /> : <GameText text={own} />}
              </li>
            );
          })}
        </ul>
        {havenLevel !== null && <p>A Hero needs level {havenLevel} to build a Haven.</p>}
      </Part>
      {described.length > 0 && (
        <Part title="Classes">
          <p>The game says of them:</p>
          <ul>
            {described.map(({ name, text = [] }) => (
              <li key={name}>
                <strong>{name}</strong> <GameText text={text} />
              </li>
            ))}
          </ul>
        </Part>
      )}
    </>
  );
}

const dust = (amount: number) => `${amount.toLocaleString("en")} Dust`;

function DraftLine({ draft: { by, era, text, heroes } }: { draft: Draft }) {
  const { amount, fromLevel, toLevel } = heroes;
  const levels = toLevel > fromLevel ? `${fromLevel}–${toLevel}` : fromLevel;
  return (
    <li>
      <ThingLink thing={by} />
      {era && ` (Era ${era})`}: {counted(amount, "Hero", "Heroes")}, level {levels}
      {text && (
        <>
          . <GameText text={text} />
        </>
      )}
    </li>
  );
}

/** Never a price without the Upkeep. */
function Mercenaries({ needs, level, upkeep, prices }: HeroRules["mercenaries"] & { prices: number[][] | null }) {
  return (
    <Part title="Mercenaries">
      {needs && (
        <p>
          Need a <ThingLink thing={needs} />.
        </p>
      )}
      <p>
        {pricesInWords(prices)} Upkeep:{" "}
        {upkeep ? `${dust(upkeep.first)} more each turn at level 1, ${upkeep.more} more for each level.` : "higher too, by an amount that is not known."}
      </p>
      {level && (
        <p>
          New ones come at level {level.first} with the first Tidefall, {counted(level.more, "level")} higher with each later one.
        </p>
      )}
      <p>Each Hero exists once: another empire may have it.</p>
    </Part>
  );
}

/** "1,500 Dust if you have hired none, 6,000 after one, 13,500 after two, plus 400 for each level above 1, before discounts." */
function pricesInWords(prices: number[][] | null): string {
  if (!prices?.[0]?.length) return "Price not known.";
  const [first, ...later] = prices.slice(0, 3).map(([atLevel1]) => atLevel1.toLocaleString("en"));
  const steps = new Set(prices.flatMap((levels) => levels.slice(1).map((price, index) => price - levels[index])));
  return [
    `${first} Dust if you have hired none`,
    ...later.map((price, index) => `${price} after ${["one", "two"][index]}`),
    // One sentence can only say it when every level costs the same more.
    ...(steps.size === 1 ? [`plus ${[...steps][0].toLocaleString("en")} for each level above 1`] : []),
    "before discounts.",
  ].join(", ");
}

function Seats({ seats }: { seats: Seat[] }) {
  const waiting = seats.filter(({ monsoons }) => monsoons !== undefined);
  return (
    <>
      {waiting.length > 0 && <p>With a City, a seat opens once so many Monsoons have started:</p>}
      <ul>
        {waiting.map(({ name, monsoons }) => (
          <li key={name}>
            {name}: {monsoons}
          </li>
        ))}
        {seats
          .filter((seat) => !waiting.includes(seat))
          .map(({ name, words }) => (
            <li key={name}>
              {name}: {words}
            </li>
          ))}
      </ul>
    </>
  );
}

/** A text without the lines that all the others have too, such as "This is one of the four Hero Attributes". */
function ownLinesOf(text: Text, all: Text[]): Text {
  const lines = (one: Text): Text[] => {
    const result: Text[] = [[]];
    for (const piece of one) {
      const [first, ...others] = (piece.text ?? "").split("\n");
      result.at(-1)!.push({ ...piece, text: first });
      result.push(...others.map((words) => [{ ...piece, icon: undefined, text: words }]));
    }
    return result;
  };
  const words = (line: Text) => lineInWords({ text: line });
  const others = all.map((one) => lines(one).map(words));
  return lines(text)
    .filter((line) => words(line) && !others.every((other) => other.includes(words(line))))
    .flatMap((line, index) => (index > 0 ? [{ text: " " }, ...line] : line));
}
