import type { ReactNode } from "react";
import { usePartInView, usePlaceOfAddress } from "@/app/place";
import { PageParts, PagePartsLine } from "./PageParts";
import styles from "./Reading.module.css";
import { small } from "./SideNav";
import { useMedia } from "./useMedia";

export interface Chapter {
  /** Its place in the address, "#too-many-cities". */
  id: string;
  title: string;
  content: ReactNode;
}

/** A page to read: one calm column, and its chapters at the left. In a small window these are in a line above it, which stays in view. */
export function Reading({ chapters }: { chapters: Chapter[] }) {
  usePlaceOfAddress(true);
  const here = usePartInView(chapters.map(({ id }) => id));
  const isSmall = useMedia(small);
  return (
    <div className={styles.reading}>
      {isSmall ? <PagePartsLine parts={chapters} here={here} /> : <PageParts parts={chapters} here={here} className={styles.chapters} />}
      <div className={styles.column}>
        {chapters.map(({ id, title, content }) => (
          <section key={id}>
            <h2 id={id} tabIndex={-1}>
              {title}
            </h2>
            {content}
          </section>
        ))}
      </div>
    </div>
  );
}
