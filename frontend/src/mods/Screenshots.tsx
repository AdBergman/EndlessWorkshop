import { useEffect, useRef, type CSSProperties } from "react";
import styles from "./ModsPage.module.css";

export interface Screenshot {
  /** The name of its file. */
  src: string;
  /** Of the file. */
  width: number;
  height: number;
  caption: string;
  /** Which part the small one shows, where the middle says little: a place as in CSS. Small ones are twice as wide as high. */
  smallShows?: string;
}

interface ScreenshotsProps {
  /** The mod. */
  of: string;
  all: Screenshot[];
  onEnlarge: (screenshot: Screenshot) => void;
}

/** Small ones, all of the same size. A press shows one whole. */
export function Screenshots({ of, all, onEnlarge }: ScreenshotsProps) {
  return all.map((one) => (
    <figure key={one.src} className={styles.screenshot}>
      <button aria-label={`Enlarge ${of} screenshot: ${one.caption}`} onClick={() => onEnlarge(one)}>
        <Picture {...one} isLazy style={{ objectPosition: one.smallShows }} />
      </button>
      <figcaption>{one.caption}</figcaption>
    </figure>
  ));
}

interface PictureProps extends Screenshot {
  isLazy?: true;
  style?: CSSProperties;
}

function Picture({ src, width, height, caption, isLazy, style }: PictureProps) {
  return <img src={`/graphics/mods/${src}.webp`} alt={caption} width={width} height={height} loading={isLazy && "lazy"} style={style} />;
}

/** One in its own size, or as large as the window. */
export function Enlarged({ onClose, ...screenshot }: Screenshot & { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);
  return (
    <dialog ref={dialog} aria-label={screenshot.caption} closedby="any" className={styles.enlarged} onClose={onClose}>
      <button onClick={() => dialog.current?.close()}>Close</button>
      <Picture {...screenshot} />
    </dialog>
  );
}
