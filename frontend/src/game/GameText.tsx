import { Fragment, use, type CSSProperties } from "react";
import { textIcon } from "./icons";
import { promisedInVain, ruledOut } from "./never";
import { StatusMentions } from "./statusMentions";
import { ThingLink } from "./ThingLink";
import type { EffectLine, Piece, Text } from "./types";
import styles from "./GameText.module.css";

/** Said of lines that a tooltip has all the same. */
export const neverHappens = "By the game's rules this never happens";

/** A text of the game with its icons, links and line breaks. */
export function GameText({ text }: { text: Text }) {
  return (
    <span className={styles.text}>
      {text.map((piece, index) => (
        <PieceOfText key={index} piece={piece} />
      ))}
    </span>
  );
}

function PieceOfText({ piece }: { piece: Piece }) {
  const icon = piece.icon && textIcon(piece.icon);
  // The game writes a loss with a hyphen, which many screen readers leave out. And "…" is a word that only a running game
  // knows: with the full stop after it that would be four dots.
  const text = piece.text && withMinus(piece.text).replace(/…\.+/g, "…");
  const does = use(StatusMentions).get(piece);
  let words = piece.link ? <ThingLink thing={piece.link}>{text ?? piece.link.name}</ThingLink> : <>{text}</>;
  if (piece.bold) words = <strong>{words}</strong>;
  if (piece.italic) words = <em>{words}</em>;
  return (
    <>
      {icon && (
        <span className={styles.icon} style={{ "--icon": `url(${icon.src})`, color: icon.color } as CSSProperties} />
      )}
      {words}
      {does && ` (${withMinus(does)})`}
    </>
  );
}

const withMinus = (text: string) => text.replace(/(^|\s)-(?=\d)/g, "$1−");

interface EffectLinesProps {
  effects: EffectLine[];
  /** What its tooltip says and no battle ever does. */
  never?: EffectLine[];
}

/** What a thing does, line by line. */
export function EffectLines({ effects, never }: EffectLinesProps) {
  const impossible = ruledOut(never);
  const inVain = promisedInVain(never);
  return (
    <>
      <ul className={styles.effects}>
        {effects.map((line, index) => (
          <li key={index} className={line.under ? styles.under : undefined}>
            <RightLine line={line} />
            {line.really && !line.really.leftOpen && (
              <small className={styles.note}>
                The game's tooltip says:{" "}
                <GameText text={line.text.map((piece) => ({ ...piece, text: piece.text?.replaceAll("\n", " · ") }))} />
              </small>
            )}
          </li>
        ))}
      </ul>
      {effects.some((line) => line.really) && (
        <small className={styles.note}>This amount comes from the game's own rules; not yet seen in play.</small>
      )}
      {impossible.length > 0 && (
        <div className="muted">
          {neverHappens}:
          <EffectLines effects={impossible} />
        </div>
      )}
      {inVain.length > 0 && (
        <small className={styles.note}>
          <InVain lines={inVain} />
        </small>
      )}
    </>
  );
}

/** What only the tooltip says. */
export function InVain({ lines }: { lines: EffectLine[] }) {
  return (
    <>
      The game's text says “
      {lines.map(({ text }, index) => (
        <Fragment key={index}>
          {index > 0 && (isHeading(lines[index - 1]) ? " " : ", ")}
          <GameText text={text} />
        </Fragment>
      ))}
      ”; its data has no such effect.
    </>
  );
}

const isHeading = ({ text }: EffectLine) => text.at(-1)?.text?.endsWith(":");

/** What a line says, with the right amount instead of a wrong one, or behind the words that leave it open. */
export function RightLine({ line: { text, really } }: { line: EffectLine }) {
  if (!really) return <GameText text={text} />;
  const amount = withMinus(really.amount);
  if (!really.leftOpen) return <>{really.of ? `${really.of}: ${amount}` : amount}</>;
  return (
    <>
      <GameText text={text} /> {really.of ? `${really.of}, ${amount}` : amount}
    </>
  );
}
