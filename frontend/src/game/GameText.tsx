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
  let words = piece.link ? <ThingLink thing={piece.link}>{piece.text ?? piece.link.name}</ThingLink> : <>{piece.text}</>;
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
    <ul className={styles.effects}>
      {effects.map((line, index) => (
        <li key={index} className={line.under ? styles.under : undefined}>
          <GameText text={line.text} />
        </li>
      ))}
    </ul>
  );
}
