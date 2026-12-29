import { useAddress } from "@/app/useAddress";
import { Explained, Part } from "@/parts/HowItWorks";

const id = "research";

/** What is the same for all technologies, under the table. */
export const HowResearchWorks = () => (
  <Explained id={id} title="How research works">
    <Part title="Eras">
      <p>Each Era unlocks after a number of technologies. Your starting technologies count.</p>
    </Part>
    <Part title="Prices">
      <p>Base prices, at Normal speed. They rise with each technology you research.</p>
    </Part>
  </Explained>
);

/** Where it stands on the page that is open. */
export const useHowResearchWorks = () => useAddress().addressWith({ explain: id });
