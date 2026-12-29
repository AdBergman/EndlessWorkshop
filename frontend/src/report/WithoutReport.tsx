import { Explained } from "@/parts/HowItWorks";
import { Choosing } from "./Choosing";
import { howToGetOne, HowToGetOne, itStays } from "./HowToGetOne";
import type { FileReading } from "./useReading";
import styles from "./ReportPage.module.css";

/** What the page is for, and how to open a report, where even the example does not come. How to get one is for who has none. */
export function WithoutReport({ reading }: { reading: FileReading }) {
  return (
    <div className={styles.without}>
      <h1>Summary</h1>
      <p className={styles.lead}>See how your last game went: who led on which turn, what every empire researched, and every City at the end.</p>
      <Choosing reading={reading} />
      <p className={styles.stays}>{itStays}</p>
      <Explained id="get-one" title={howToGetOne}>
        <HowToGetOne />
      </Explained>
    </div>
  );
}
