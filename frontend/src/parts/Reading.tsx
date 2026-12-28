import type { ReactNode } from "react";
import { usePartInView, usePlaceOfAddress } from "@/app/place";
import { PlaceLink } from "@/app/PlaceLink";
import styles from "./Reading.module.css";

export interface Chapter {
  /** Its place in the address, "#too-many-cities". */
  id: string;
  title: string;
  content: ReactNode;
}

/** A page to read: one calm column, and its chapters at the left. In a small window these stand above it. */
export function Reading({ chapters }: { chapters: Chapter[] }) {
  usePlaceOfAddress(true);
  const here = usePartInView(chapters.map(({ id }) => id));
  return (
    <div className={styles.reading}>
      <nav aria-label="On this page" className={styles.chapters}>
        <ul>
          {chapters.map(({ id, title }) => (
            <li key={id}>
              <PlaceLink id={id} aria-current={id === here ? "location" : undefined}>
                {title}
              </PlaceLink>
            </li>
          ))}
        </ul>
      </nav>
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
