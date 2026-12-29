import { Fragment, use } from "react";
import { Icon } from "@/parts/Icon";
import { explained } from "./gameWords";
import { textIcon } from "./icons";
import { joinAlike } from "./joinedLines";
import { promisedInVain, ruledOut } from "./never";
import { StatusMentions } from "./statusMentions";
import { ThingLink } from "./ThingLink";
import type { EffectLine, Piece, Text } from "./types";
import { withMinus } from "./words";
import styles from "./GameText.module.css";

/** Said of lines that a tooltip has all the same. */
export const neverHappens = "By the game's rules this never happens";

/** A text of the game with its icons, links and line breaks. */
export function GameText({ text }: { text: Text }) {
  return (
    <span className={styles.text}>
      {text.map((piece, index) => (
        <PieceOfText key={index} piece={piece} before={text[index - 1]} next={text[index + 1]} />
      ))}
    </span>
  );
}

/** What a thing does. In a text the game links its words itself, but not in these. */
export const GameLine = ({ text }: { text: Text }) => <GameText text={text.flatMap(explained)} />;

const wordsIn = (piece?: Piece) => piece?.text ?? piece?.link?.name ?? "";

/** The word of a picture can stand in the next piece. */
const isOnlyPicture = (piece?: Piece) => Boolean(piece?.icon && textIcon(piece.icon)) && wordsIn(piece).trim() === "";

function PieceOfText({ piece, before, next }: { piece: Piece; before?: Piece; next?: Piece }) {
  const icon = piece.icon && textIcon(piece.icon);
  // "…" is a word that only a running game knows: with the full stop after it that would be four dots.
  const text = withMinus(wordsIn(piece)).replace(/…\.+/g, "…");
  const does = use(StatusMentions).get(piece);
  // A few of the game's texts leave out the space between a picture and its word.
  const hasWord = icon && /^[\p{L} \u00a0]/u.test(text || wordsIn(next));
  const own = hasWord || isOnlyPicture(before) ? text.replace(/^[ \u00a0]+/, "") : text;
  let words = piece.link ? <ThingLink thing={piece.link}>{own}</ThingLink> : <>{own}</>;
  if (piece.bold) words = <strong>{words}</strong>;
  if (piece.italic) words = <em>{words}</em>;
  return (
    <>
      {icon && (
        <span className={styles.beforeItsWord}>
          <Icon {...icon} />
          {hasWord && "\u00a0"}
        </span>
      )}
      {words}
      {does && ` (${withMinus(does)})`}
    </>
  );
}

interface EffectLinesProps {
  effects: EffectLine[];
  /** What its tooltip says and no battle ever does. */
  never?: EffectLine[];
}

/** What a thing does, line by line, with the right amounts. A page of things that have others in their tooltips says so at its foot: AboutAmounts. */
export function EffectLines({ effects, never }: EffectLinesProps) {
  const impossible = ruledOut(never);
  const inVain = promisedInVain(never);
  return (
    <>
      <ul className={styles.effects}>
        {joinAlike(effects).map((line, index) => (
          <li key={index} className={line.under ? styles.under : undefined}>
            <RightLine line={line} />
          </li>
        ))}
      </ul>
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
      The game's text also says “
      {lines.map(({ text }, index) => (
        <Fragment key={index}>
          {index > 0 && (isHeading(lines[index - 1]) ? " " : ", ")}
          <GameText text={text} />
        </Fragment>
      ))}
      ”, but its data has no such effect.
    </>
  );
}

const isHeading = ({ text }: EffectLine) => text.at(-1)?.text?.endsWith(":");

/** What a line says, with the right amount instead of a wrong one, or behind the words that leave it open. The foot of the page says where it comes from: AboutAmounts. */
export function RightLine({ line: { text, really } }: { line: EffectLine }) {
  if (!really) return <GameLine text={text} />;
  const amount = withMinus(really.amount);
  if (!really.leftOpen) return <>{really.of ? `${really.of}: ${amount}` : amount}</>;
  return (
    <>
      <GameLine text={text} /> {really.of ? `${really.of}, ${amount}` : amount}
    </>
  );
}
