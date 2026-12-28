import { contentsAddress } from "@/app/addresses";
import { Tabs } from "@/parts/Tabs";
import styles from "./CodexTabs.module.css";

const tabs = [
  { name: "Contents", address: contentsAddress() },
  { name: "Words", address: "/codex?view=words" },
  { name: "Winning", address: "/codex?view=winning" },
];

/** The parts of the Codex. An entry has none of them: it has its list, and the way back. */
export const CodexTabs = ({ current }: { current: "Contents" | "Words" | "Winning" }) => (
  <div className={styles.tabs}>
    <Tabs label="Parts of the Codex" tabs={tabs.map((tab) => ({ ...tab, current: tab.name === current }))} />
  </div>
);
