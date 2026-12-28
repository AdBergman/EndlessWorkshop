import { useEffect, useRef } from "react";
import styles from "./ModsPage.module.css";

export interface Screenshot {
  /** The name of its file. */
  src: string;
  /** Of the file. A picture is never drawn larger than it is. */
  width: number;
  height: number;
  caption: string;
}

interface ScreenshotsProps {
  /** The mod. */
  of: string;
  all: Screenshot[];
  onEnlarge: (screenshot: Screenshot) => void;
}

/** The first one large, and the others under it: two, then three in a row. */
export function Screenshots({ of, all, onEnlarge }: ScreenshotsProps) {
  return (
    <div className={styles.screenshots}>
      {all.map((one) => (
        <figure key={one.src} style={{ maxWidth: one.width }}>
          <button aria-label={`Enlarge ${of} screenshot: ${one.caption}`} onClick={() => onEnlarge(one)}>
            <Picture {...one} isLazy />
          </button>
          <figcaption>{one.caption}</figcaption>
        </figure>
      ))}
    </div>
  );
}

function Picture({ src, width, height, caption, isLazy }: Screenshot & { isLazy?: true }) {
  return <img src={`/graphics/mods/${src}.webp`} alt={caption} width={width} height={height} loading={isLazy && "lazy"} />;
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
