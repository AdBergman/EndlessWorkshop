import type { CSSProperties } from "react";
import { textIcon } from "./icons";
import { ThingLink } from "./ThingLink";
import type { EffectLine, Piece, Text } from "./types";
import styles from "./GameText.module.css";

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
  // The game writes a loss with a hyphen, which many screen readers leave out.
  const text = piece.text?.replace(/(^|\s)-(?=\d)/g, "$1−");
  let words = piece.link ? <ThingLink thing={piece.link}>{text ?? piece.link.name}</ThingLink> : <>{text}</>;
  if (piece.bold) words = <strong>{words}</strong>;
  if (piece.italic) words = <em>{words}</em>;
  return (
    <>
      {icon && (
        <span className={styles.icon} style={{ "--icon": `url(${icon.src})`, color: icon.color } as CSSProperties} />
      )}
      {words}
    </>
  );
}

/** What a thing does, line by line. */
export function EffectLines({ effects }: { effects: EffectLine[] }) {
  return (
    <>
      <ul className={styles.effects}>
        {effects.map((line, index) => (
          <li key={index} className={line.under ? styles.under : undefined}>
            <RightLine line={line} />
            {line.really && (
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
    </>
  );
}

/** What a line says, with the right amount where the game's tooltip has a wrong one. */
export function RightLine({ line: { text, really } }: { line: EffectLine }) {
  if (!really) return <GameText text={text} />;
  return <>{really.of ? `${really.of}: ${really.amount}` : really.amount}</>;
}
