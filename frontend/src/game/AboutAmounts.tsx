import { Explained, Part } from "@/parts/HowItWorks";
import { GameText, RightLine } from "./GameText";
import type { EffectLine, Ref, Text } from "./types";

interface AmountsProps {
  /** What the page says things about. Only those are named whose tooltip has another amount. The same one can come more than once. */
  things: { ref: Ref; effects?: EffectLine[] }[];
}

const correctedIn = (things: AmountsProps["things"]) => things.filter(({ effects }) => effects?.some(({ really }) => really));

/**
 * A part of what is explained at the foot of a page: where the amounts come from, and the right one beside that of the game's tooltip. The
 * list of the page has only the right one, or every such line would be three.
 */
export function Amounts({ things }: AmountsProps) {
  const others = new Map(correctedIn(things).map((thing) => [thing.ref.key, thing]));
  if (others.size === 0) return null;
  return (
    <Part title="Amounts" isWide>
      <p>They come from the rules in the game's data, and are not yet seen in play. Some tooltips of the game say something else:</p>
      <ul>
        {[...others.values()]
          .toSorted((a, b) => a.ref.name.localeCompare(b.ref.name, "en"))
          .map(({ ref, effects = [] }) => (
            <li key={ref.key}>
              <strong>{ref.name}</strong>{" "}
              {effects
                .filter(({ really }) => really)
                .map((line) => ({ ...line, text: inOneLine(line.text) }))
                .map((line, index) => (
                  <div key={index}>
                    <RightLine line={line} />
                    <div className="muted">Tooltip: {line.really!.leftOpen ? "no amount" : <GameText text={line.text} />}</div>
                  </div>
                ))}
            </li>
          ))}
      </ul>
    </Part>
  );
}

/** The same for a page that explains nothing else. */
export const AboutAmounts = ({ things }: AmountsProps) =>
  correctedIn(things).length > 0 && (
    <Explained id="amounts" title="Source of the amounts">
      <Amounts things={things} />
    </Explained>
  );

const inOneLine = (text: Text): Text => text.map((piece) => ({ ...piece, text: piece.text?.replace(/\n+/g, ", ") }));
